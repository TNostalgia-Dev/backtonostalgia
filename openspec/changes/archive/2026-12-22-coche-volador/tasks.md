# Tasks

## 1. Vuelo en `scene.ts`

- [x] 1.1 Añadir los `MotionValue` `carHop`, `carRoll` y `carLand` y la función `runHop(random)` con la secuencia de design.md (decisión 1): subida en `HOP_UP_MS` (700), giro de `±2π` en `HOP_ROLL_MS` (900) con un sentido al azar, bajada en `HOP_DOWN_MS` (800) y traqueteo con `carLand` 1 → 0 en `JOLT_MS`. Exportar `HOP_HEIGHT` = 1. Ponerlos en reposo en el `afterEach` de `src/test/setup.ts`. Tests con temporizadores falsos en `scene.test.ts`:
  - a los 700 ms `carHop` vale 1 y `carRoll` 0;
  - a los 1600 ms `|carRoll|` vale `2π`, con el signo que da `random`;
  - a los 2400 ms `carHop` vale 0;
  - al acabar, los tres valores están en reposo;
  - una segunda llamada en pleno vuelo no cambia nada;
  - con movimiento reducido no se mueve nada.
- [x] 1.2 Bandera `warping` en `runWarp` (con `try/finally`) y `landCar()` al empezar el salto (design.md, decisión 4). `runHop` no arranca con `warping` y sus `sleep` pendientes quedan sin efecto tras `landCar()`. Tests en `scene.test.ts`:
  - `runHop` durante `runWarp(5)` no mueve `carHop`;
  - con el coche girando (`runHop` + 1000 ms), `runWarp(14)` deja `carHop` a 0 y `carRoll` a 0 antes de 250 ms, y no se vuelve a mover;
  - `runWarp(14)` se resuelve en `warpTotal(14)` con y sin vuelo previo;
  - tras resolverse `runWarp`, `runHop` vuelve a funcionar.

## 2. Pose, toque y chorros en `car.ts`

- [x] 2.1 `carPose` con `hop`, `roll` y `land` (design.md, decisión 2). Tests en `car.test.ts`:
  - con `hop` 1, `y` sube exactamente `HOP_HEIGHT · carWidth(w)` y `x`, `width` y `scale` no cambian;
  - con `roll` = π, `tilt` aumenta en π;
  - con `hop` > 0 no hay `cruiseJolt`;
  - con `land` 1 hay vibración de como mucho `JOLT_PX`, y con `land` 0, ninguna.
- [x] 2.2 `hitsCar(pose, x, y)` con `HIT_MARGIN` (design.md, decisión 3). Tests:
  - el centro del coche acierta;
  - un punto a 5 px fuera de la caja acierta;
  - un punto a 20 px fuera, no.
- [x] 2.3 `hopJets(hop, rollVelocity)` y `stepVapor(particles, dt, jets, random)` reutilizando `age` (design.md, decisión 5). Tests:
  - con `hop` 0 y sin giro no hay chorros;
  - `down` vale 1 cerca del suelo y menos arriba;
  - `side` crece con `|rollVelocity|` y lleva su signo;
  - `stepVapor` no pasa de `MAX_VAPOR`, mueve las partículas en la dirección de su chorro y las quita al acabar su vida.

## 3. Dibujo y escucha en `DeLorean.tsx`

- [x] 3.1 Leer `carHop`, `carRoll` (y su `getVelocity()`) y `carLand` en `tick` y pasarlos a `carPose`. Dibujar el vapor (antes del coche) y las llamas azul pálido en modo `lighter` (después), con emisores debajo de las ruedas y en los costados vía `carPoint` (design.md, decisión 5). En `DeLorean.test.tsx`, con `carHop` y `carRoll` animándose, los fotogramas se dibujan sin errores y llaman a `drawImage`.
- [x] 3.2 Guardar la última pose y escuchar `pointerdown` en `document`: puntero principal, sin elemento interactivo (`closest(INTERACTIVO)`) y con `hitsCar` → `runHop()`. Quitar la escucha al desmontar y no registrarla con movimiento reducido. Tests en `DeLorean.test.tsx` (con un fotograma ya pasado):
  - un `pointerdown` en el centro del coche sobre `document.body` pone a animar `carHop`;
  - sobre un `<button>` colocado en ese punto, no;
  - lejos del coche, no;
  - tras desmontar, no.
- [x] 3.3 Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`: todo en verde.

## 4. Comprobación en el navegador

Con la skill verificar-en-navegador y un gancho en `translate` y `rotate` del contexto del canvas `.scene-car` que anote la `y` y el ángulo del coche en cada fotograma.

- [x] 4.1 Portada en 1280 × 800:
  - pulsar en el centro del coche, comprobando antes con `document.elementFromPoint` que ahí no hay ningún botón ni enlace;
  - la `y` del coche sube unos `carWidth` (84 px) en ~0,7 s;
  - el ángulo recorre 2π (en positivo o en negativo) entre ~0,7 y ~1,6 s;
  - el coche vuelve a su `y` de partida hacia los 2,4 s;
  - guardar capturas en ~0,3 s, ~1,1 s y ~2,0 s en `.playwright-mcp/capturas/` y ver en ellas el vapor blanco debajo y los chorros laterales.
- [x] 4.2 Portada: pulsar dos veces seguidas sobre el coche → hay un solo vuelo (un solo giro de 2π en total).
- [x] 4.3 Portada: pulsar el botón "Jugar" en un punto que se solape con la caja del coche (si lo hay; si no, cualquier punto del botón) → la ruta cambia a la del juego y la `y` del coche no cambia.
- [x] 4.4 Móvil (360 × 640) en /jugar, con una pregunta abierta:
  - pulsar sobre el coche fuera del dock → vuela y el texto de la pregunta sigue igual;
  - en la captura, durante el giro, el coche no queda tapado por el dock ni se sale de la pantalla.
- [x] 4.5 Con `prefers-reduced-motion: reduce` emulado: pulsar sobre el coche → la `y` y el ángulo no cambian.
- [x] 4.6 El corte del vuelo al pulsar "Viajar" no se comprueba en el navegador: necesita cerrar una pregunta con puntos en el momento justo. Lo cubren los tests con temporizadores falsos de la tarea 1.2.

## 5. Sin vuelo sobre texto y cursor de mano

- [x] 5.1 En `DeLorean.tsx`, el toque no hace volar el coche si cae sobre las letras de un texto del elemento pulsado: se mira con `Range.getClientRects` de sus nodos de texto directos, después de `hitsCar` (design.md, decisión 3). Test en `DeLorean.test.tsx`: un `pointerdown` en el centro del coche sobre un `<p>` con texto cuyos rectángulos (`Range.prototype.getClientRects`, que jsdom no tiene) cubren el punto no pone a animar `carHop`; con rectángulos lejos del punto, sí.
- [x] 5.2 `scene.ts` exporta `hopReady()` (ni salto, ni vuelo, ni movimiento reducido) y `runHop` la usa. En `DeLorean.tsx`, con `pointermove` y tras cada `pointerdown`, `document.body.style.cursor` vale `pointer` si un toque en ese punto haría volar el coche y `''` si no; se quita al desmontar. Tests en `scene.test.ts` (`hopReady` falso en pleno vuelo, en un salto y con movimiento reducido) y en `DeLorean.test.tsx`:
  - pasar sobre el coche pone la mano;
  - apartarse, pasar sobre un botón o sobre un texto la quita;
  - pulsar el coche la quita;
  - tras desmontar, `cursor` vale `''`.

  Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 5.3 En el navegador, en la portada a 1280 × 800:
  - con el ratón en el centro del coche, `getComputedStyle(document.elementFromPoint(x, y)).cursor` vale `pointer`;
  - a 200 px del coche, no;
  - sobre las letras de "Cómo se juega" o de los textos de la portada, no, y un clic ahí no mueve el coche;
  - justo después de pulsar el coche, moviendo el ratón con él, no es `pointer`, y vuelve a serlo al aterrizar y mover el ratón.

## 6. Giro durante la subida y chorros arriba y abajo

- [x] 6.1 `scene.ts`: `HOP_UP_MS` = 1100 y `HOP_ROLL_MS` = 800. El giro empieza en `HOP_UP_MS − HOP_ROLL_MS`, con la subida en marcha, y acaba con ella; luego baja sin pausa (design.md, decisión 1). El corte sigue parando la subida y el giro. Adaptar los tests de `scene.test.ts`:
  - a los 300 ms `carRoll` vale 0 y `carHop` está a medias;
  - a los 700 ms `carRoll` ya se mueve y `carHop` aún no vale 1;
  - a los 1100 ms `carHop` vale 1 y `|carRoll|` 2π;
  - a los 1900 ms `carHop` vale 0, y el traqueteo y el reposo siguen como antes.
- [x] 6.2 `car.ts`: `hopJets` devuelve `{ down, spin }`, con `down` multiplicado por `1 − |spin|` (decisión 5). `DeLorean.tsx`: los chorros del giro salen del centro del techo y de los bajos (`CAR_BOX` 50, 0 y 50, 68), en sentidos opuestos a lo largo del coche, y se quitan los laterales. Tests en `car.test.ts`:
  - con el giro a tope, `down` vale 0;
  - sin giro, `down` como antes;
  - `spin` crece con la velocidad y lleva su signo.

  Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 6.3 En el navegador, en la portada a 1280 × 800:
  - el ángulo empieza a cambiar antes de que la `y` llegue a lo más alto y acaba de dar 2π cuando llega;
  - la `y` empieza a bajar en menos de 100 ms desde que acaba el giro;
  - el coche está otra vez en su sitio hacia los 1,9 s;
  - en una captura a media vuelta solo hay vapor arriba y abajo del coche, no en los costados.

## 7. Chorros del giro: rueda contraria y escape del lado del giro

- [x] 7.1 Mover `VENTS` y `hopJetList` de `DeLorean.tsx` a `car.ts` y cambiar los chorros del giro (design.md, decisión 5): la rueda del lado contrario al giro sopla hacia abajo con `max(down, |spin|)`, la del lado del giro solo con `down`, y el escape del lado del giro sopla hacia arriba desde el centro de su borde superior; se quitan los del techo y los bajos. Tests en `car.test.ts`, con el coche recto:
  - girando a tope hacia la derecha (`spin` 1) hay dos chorros: uno en la rueda izquierda hacia abajo y otro en lo alto del escape derecho hacia arriba;
  - con `spin` −1, al revés;
  - sin giro y en el aire, solo los dos de las ruedas, hacia abajo;
  - en el suelo y sin giro, ninguno;
  - con el coche girado 90°, los chorros giran con él.

  Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 7.2 En el navegador, en la portada a 1280 × 800, con el contenido oculto solo para la captura: en capturas a ~600 ms y ~800 ms del toque se ve vapor bajo una sola rueda y sobre un solo escape, en lados opuestos.

## 8. Caída progresiva y chorros solo donde toca

- [x] 8.1 `scene.ts`: subida con `easeOut` (velocidad 0 arriba) y bajada en dos tramos: `[1, HOP_BRAKE_AT, 0]` en `times` `[0, 0,75, 1]` con `easeIn` y `easeOut` (design.md, decisión 1). Exportar `HOP_BRAKE_AT` = 0,25. Tests en `scene.test.ts`:
  - 50 ms antes de acabar la subida, `carHop` ya pasa de 0,97;
  - en la bajada cae menos en sus primeros 150 ms que en los 150 siguientes;
  - al 75 % de la bajada, `carHop` vale ~`HOP_BRAKE_AT`;
  - al final, 0.
- [x] 8.2 `car.ts`: `hopJets(hop, hopVelocity, roll, rollVelocity)` (decisión 5); `DeLorean.tsx` le pasa `carHop.getVelocity()`, `carRoll.get()` y `carRoll.getVelocity()`. Tests en `car.test.ts`:
  - mientras gira, `down` vale 0 y `|spin|` es al menos `ROLL_JET_MIN` aunque la velocidad sea casi 0, con el signo de `roll`;
  - subiendo, `down` como antes;
  - cayendo, 0 por encima de `HOP_BRAKE_AT` y 1 por debajo;
  - con `spin` ≠ 0 y `down` 0, `hopJetList` da exactamente dos chorros.

  Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 8.3 En el navegador, en la portada a 1280 × 800, con un gancho que cuente las llamas de cada fotograma (`createLinearGradient` del canvas del coche) y su posición en los ejes del coche:
  - de 0 a ~300 ms, dos llamas abajo;
  - durante todo el giro, exactamente dos: una abajo en el lado contrario al giro y otra arriba en el del giro;
  - en la primera parte de la bajada, ninguna;
  - en el tramo final, dos abajo;
  - en la bajada, la `y` del coche avanza menos en sus primeros 150 ms que en los 150 siguientes.

## 9. Sin vuelo sobre ningún contenido

- [x] 9.1 `DeLorean.tsx`: sustituir `overText` por `overContent(target, x, y)` (design.md, decisión 3), usado en el toque y en el cursor. Tests en `DeLorean.test.tsx`:
  - sobre un `div` con color de fondo, uno con borde, uno con sombra o un `img` que tapan el centro del coche (o dentro de uno de ellos) no vuela ni pone la mano;
  - sobre un `div` transparente, sí;
  - los tests del texto siguen pasando.

  Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 9.2 En el navegador:
  - portada a 1280 × 800: pulsar en el centro del coche (contenedor transparente) sigue haciéndolo volar;
  - con una tarjeta de prueba (`div` con fondo) puesta encima del coche: la mano no aparece y pulsar no lo mueve;
  - en /jugar a 360 × 640: pulsar el coche donde no hay contenido lo hace volar, y pulsar el fondo del dock en la vertical del coche no lo mueve.
