# Design

## Context

- El coche se dibuja en un canvas a pantalla completa (`.scene-car`), dentro de la capa de fondo `.scene`. Ese canvas tiene `pointer-events: none` y `aria-hidden`, y queda detrás del contenido (`z-index: 0`).
- `DeLorean.tsx` calcula la pose en cada fotograma con `carPose` (`car.ts`), una función pura. Lee los valores de `motion` que anima `runWarp` (`scene.ts`): `warp`, `carLift`, `carCharge`, `carShot`, `carSway`, `carSide` y `carEntry`.
- `runWarp` se llama desde `PlayPage` al pulsar "Viajar". Los primeros `LIFT_START_MS` (1400 ms) del salto el coche sigue en la carretera, acelerando.
- Con movimiento reducido, `DeLorean` pinta un solo fotograma y no hay bucle de animación.

Motivación y alcance: ver proposal.md. Requisitos: ver `specs/scene-car/spec.md`.

## Goals / Non-Goals

**Goals:**
- Que el vuelo sea otra capa de la pose, que se suma a la de crucero sin tocar las fases del salto, para que `runWarp` y sus tiempos no cambien.
- Que se pueda probar con el reloj falso y con funciones puras, como el salto.

**Non-Goals:**
- Que el canvas reciba eventos o tenga semántica accesible.
- Sonido de los propulsores.
- Un giro en 3D (guiñada): el sprite solo tiene la vista trasera.

## Decisions

### 1. Tres valores animados y una secuencia con tiempos fijos

En `scene.ts`:
- `carHop`: altura del vuelo, de 0 (carretera) a 1 (`HOP_HEIGHT` anchos de crucero por encima).
- `carRoll`: giro en radianes, que se suma a la inclinación.
- `carLand`: traqueteo del aterrizaje, de 1 a 0.

`runHop(random)` los anima con los mismos tiempos:

```
 0       300 ms                     1100 ms            1900 ms   +LAND_MS
 |------------- SUBIDA ---------------|---- BAJADA ----|-- traqueteo --|
 carHop  0 -------------------------> 1 (easeOut)  1 -> 0,25 (easeIn) -> 0 (easeOut)
 carRoll 0  |------- GIRO ----------->| (al acabar: jump 0)
            0 -> dir*2pi (easeInOut)
 carLand                                                1 -> 0 (LAND_MS)
```

- `dir` = ±1 al azar.
- `HOP_UP_MS` = 1100, `HOP_ROLL_MS` = 800, `HOP_DOWN_MS` = 800. El giro ocupa el último tramo de la subida y acaba justo arriba; en cuanto acaba, el coche baja. No hay tramo quieto en el aire: con el giro aparte (una versión anterior: subida 700 ms, giro 900 ms con el coche arriba, bajada 800 ms) parecía que se sostenía. 
- La bajada va en dos tramos con fotogramas clave: cae de 1 a `HOP_BRAKE_AT` (0,25) en el 75 % del tiempo con `easeIn`, desde velocidad 0 en lo más alto (como la gravedad), y frena de ahí a 0 con `easeOut`. Como las dos curvas son simétricas y el tramo de frenada tiene la misma proporción altura/tiempo, la velocidad no da saltos al pasar de uno a otro. Se probó y se descartó no pararse en lo más alto: el usuario prefiere la parada de la cima, la de una parábola.
- `HOP_HEIGHT` = 1 es el ajuste a ojo: el mínimo para que el coche no atraviese el asfalto al girar es unos 0,3 anchos (media diagonal de `CAR_BOX` ≈ 0,6 frente a media altura 0,34).
- La secuencia usa `animate` y `sleep`, igual que `runWarp`, y guarda los controles de cada `animate` para poder pararlos (decisión 4).
- **No arranca** si:
  - hay movimiento reducido;
  - hay un salto en marcha (bandera `warping`, decisión 4);
  - ya hay un vuelo en marcha: `carHop`, `carRoll` o `carLand` están animándose (`isAnimating()`) o fuera de reposo.
- **Alternativa descartada:** un solo valor de progreso (0 → 1) y una función pura que derive altura, giro y chorros. Es más fácil de probar, pero el corte de la decisión 4 no se puede expresar como un progreso: el coche baja desde donde esté, no "avanza" hasta el final.

### 2. `carPose` suma el vuelo a la pose

`PoseInput` gana `hop`, `roll` y `land`:
- `y -= hop · HOP_HEIGHT · carWidth(w)`. Es vertical pura, sin cambio de `x` ni de escala.
- `tilt += roll`.
- El traqueteo de crucero (`cruiseJolt`) se apaga con `hop > 0`, porque en el aire no hay asfalto. Al aterrizar, `land` añade una vibración como la de `cruiseJolt`: `JOLT_PX · land² · sin(2π·JOLT_HZ·t)`.

Como es una suma, si un vuelo se corta al empezar un salto (decisión 4), la vuelta del coche se combina sin más con el arranque por la carretera.

### 3. Detectar el toque: escucha en `document` y caja del coche

- `car.ts` exporta `hitsCar(pose, x, y)`. Es verdadero si el punto cae en la caja del coche (`pose.width` × alto de `CAR_BOX`, centrada en `pose.x`, `pose.y`), ampliada `HIT_MARGIN` (8 px) por cada lado. En móvil el coche mide unos 44 × 30 px y sin margen sería difícil de acertar. No se tiene en cuenta la inclinación, porque solo se comprueba en crucero, con `tilt` ≈ 0.
- En el `useEffect` de `DeLorean`:
  - el bucle guarda la última pose;
  - se registra `pointerdown` en `document`, solo con el puntero principal (`isPrimary`, `button === 0`);
  - si `event.target.closest(INTERACTIVO)` no encuentra nada, `hitsCar(últimaPose, clientX, clientY)` es verdadero y el punto no cae sobre contenido (`overContent`), llama a `runHop()`. Cuenta como contenido:
    - las letras de un texto del elemento pulsado;
    - cualquier elemento entre el pulsado y `body` (sin contar `body` ni `html`, que pintan el fondo de la página) que sea una imagen, un SVG, un vídeo o un canvas, o que pinte algo: color de fondo no transparente, imagen de fondo, borde visible (o `border-image`), sombra o `backdrop-filter`.

    Así una tarjeta, el dock o un texto lo tapan sin enumerarlos, y los contenedores de maqueta, transparentes, no. Lo de las letras se mira con los rectángulos (`Range.getClientRects`) de sus nodos de texto directos: `event.target` es siempre el elemento más profundo bajo el punto, así que basta con sus hijos de texto. Va en último lugar, solo si el punto ya cae en el coche;
  - con `pointermove`, la misma comprobación (más `hopReady()`: ni salto, ni vuelo, ni movimiento reducido) pone `cursor: pointer` en `document.body` o lo quita. Al pulsar el coche se vuelve a calcular, así que el cursor deja de ser una mano en cuanto despega. Si el ratón se queda quieto hasta que el coche aterriza, la mano no vuelve hasta que se mueve;
  - `INTERACTIVO` = `a, button, input, textarea, select, label, summary, dialog, [role="button"], [role="link"], [contenteditable]`;
  - el listener se quita al desmontar.

  Con movimiento reducido no se registra.
- El canvas sigue con `pointer-events: none` y `aria-hidden`. Así se cumple el requisito de que un clic sobre un botón llega al botón, sin tocar el orden de capas.
- `pointerdown` en vez de `click` porque responde en el acto en táctil. Un clic de teclado no pasa por aquí: va a un elemento enfocado, que ya es interactivo.
- **Alternativa descartada:** dar `pointer-events` al canvas solo en la zona del coche. Un canvas no tiene zonas, y subirlo de capa taparía el contenido.

### 4. "Viajar" corta el vuelo; el salto no espera

- `scene.ts` lleva una bandera de módulo `warping`. `runWarp` la pone a `true` al empezar (después de comprobar el movimiento reducido) y a `false` al resolverse, en un `try/finally`.
- `runWarp` llama a `landCar()` antes de su primer `animate`. `landCar()` hace lo siguiente:
  - para los controles del vuelo en curso y deja sin efecto los `sleep` pendientes de `runHop`, con un contador de vuelo que `runHop` comprueba tras cada `await`;
  - anima `carHop` a 0 y `carRoll` a la vuelta entera más cercana (`round(roll / 2π) · 2π`) en `HOP_CUT_MS` (200 ms, `easeOut`), y luego pone `carRoll` a 0 con `jump`;
  - pone `carLand` a 0 con `jump`.
- `landCar()` no se espera: durante esos 200 ms el coche ya está acelerando por la carretera (`LIFT_START_MS` = 1400 ms), así que `warpDuration` y `warpTotal` no cambian.
- **Alternativa descartada:** que el salto espere a que el coche aterrice. Retrasaría hasta 2 s una acción del juego por un easter egg.

### 5. Chorros de hidrógeno: partículas propias y estado derivado

- **Intensidad, derivada de los valores animados** (sin valores nuevos), con una función pura `hopJets(hop, rollVelocity)`:
  - `hopJets(hop, hopVelocity, roll, rollVelocity)`;
  - mientras gira (`roll` ≠ 0, de principio a fin de la vuelta): `down` = 0 y `spin` con el signo de `roll` y fuerza `ROLL_JET_MIN` (0,4) más lo que dé su velocidad, para que se vea desde el principio de la vuelta. Antes salía de la velocidad del giro y `down` era `1 − |spin|`, así que al empezar y al acabar la vuelta seguían las dos ruedas;
  - subiendo: `down` = 1 cerca del suelo y 0,6 arriba;
  - cayendo (`hopVelocity` < 0): `down` = 0 hasta `HOP_BRAKE_AT` y 1 por debajo, con un paso suave.
- **Emisores y dirección**, en `hopJetList(pose, down, spin)` de `car.ts`. Es una función pura, junto con `VENTS`, que pasa de `DeLorean.tsx` a `car.ts` para poder probarla.
- **Emisores**, en unidades de `CAR_BOX` y pasados a pantalla con `carPoint`, para que sigan al coche cuando gira:
  - hacia abajo, debajo de cada rueda (`WHEELS`);
  - del giro, con fuerza `|spin|`. Girando hacia la derecha (`spin` > 0, sentido horario):
    - la rueda izquierda (la del lado contrario) sopla hacia abajo, con fuerza `max(down, |spin|)`, y la derecha se apaga con `down`;
    - arriba, el escape derecho (el del lado del giro) sopla hacia arriba desde el centro de su borde superior.

    Hacia la izquierda, al revés. Uno sube el lado contrario y el otro baja el del giro: es el par que lo hace girar.
  - Versiones anteriores, descartadas: chorros en los costados, y luego en el centro del techo y de los bajos.
- **Partículas:** una lista nueva, `vapor`, avanzada con `stepVapor(particles, dt, jets, random)`, que reutiliza `age` de `car.ts`. Cada chorro tiene dirección y caudal. El vapor sale rápido y se frena y se abre al envejecer. Tope `MAX_VAPOR`, como `MAX_PARTICLES`.
- **Dibujo:**
  - una llama corta en cada emisor, un gradiente azul pálido (`#bfe3ff` → transparente) en modo `lighter`, casi invisible, como la llama de hidrógeno;
  - el vapor blanco translúcido (`rgb(255 255 255 / 0.5)`), que crece y se apaga.

  No usa los colores de la época: el vapor es vapor. El orden es: vapor → coche → llamas.
- **Alternativa descartada:** reutilizar `stepTrail`. Sus partículas caen con `groundSpeed(warp)` desde los pilotos; habría que torcerla para chorros con dirección propia.

### 6. Reposo entre tests

`src/test/setup.ts` pone `carHop`, `carRoll` y `carLand` a 0 y `warping` a `false` en el `afterEach`. Para esto último, `scene.ts` exporta `resetHop()`, o el `finally` de `runWarp` ya lo garantiza si los tests esperan a su promesa.

## Risks / Trade-offs

- **[Contenedor transparente con algo pintado por un pseudoelemento (`::before`) o por un hijo que no está bajo el punto]:** no cuenta como contenido. → Es raro en el escenario; si aparece, se le da fondo o se amplía `overContent`.
- **[El giro asoma por detrás de "Jugar" en la portada de escritorio]:** el coche en reposo está a 20 px del botón y al girar barre ~50 px de radio. → Aceptado por el usuario: el coche va por detrás del contenido.
- **[Empezar a seleccionar texto encima del coche lo hace volar]** → Inofensivo; se acepta.
- **[`getVelocity()` de `motion` en el bucle del canvas]:** depende de que `motion` siga muestreando la velocidad de un `MotionValue` animado. → Hay un test de `hopJets` con velocidades dadas. Si fallara, el chorro lateral se puede derivar de la fase del giro, de `carRoll` a lo largo de `2π`.
- **[Corte con el coche a media vuelta]:** la vuelta entera más cercana puede estar a media vuelta, así que el coche gira 180° en 200 ms. → Rápido pero legible, y es un caso raro.
