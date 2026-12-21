# Tasks

## 1. Línea de tiempo en `scene.ts`

- [x] 1.1 Rehacer las duraciones (design.md, decisión 1):
  - añadir `LIFT_MS` = 500, `CHARGE_MS` = 700 y `CHARGE_WARP` = 0,5, y bajar `ACCEL_MS` a 900;
  - `warpDuration(años) = ACCEL_MS + LIFT_MS + CHARGE_MS + min(3800, 500 + 75·años)`;
  - `warpTotal = warpDuration + FLASH_IN_MS + BRAKE_MS`;
  - quitar `warpPeak`, `flashStrength` e `isLongJump`.

  Tests en `scene.test.ts`: `warpDuration(14)` vale 3650; `warpDuration(60)` no pasa de 5900; `warpDuration(1)` pasa de 2600.
- [x] 1.2 Añadir `groundSpeed(warp) = 1 + warp·WARP_BOOST` y usarla en `roadPhase` (design.md, decisión 2). Los tests de `roadPhase` siguen pasando sin cambios.
- [x] 1.3 Valores del coche:
  - añadir los `MotionValue` `carCharge`, `carShot` y `carSide`, y quitar `carVanish`;
  - ponerlos a su valor de crucero en el `afterEach` de `src/test/setup.ts`;
  - `Impact` deja de existir y `onImpact` pasa a `() => void`.
- [x] 1.4 Reescribir `runWarp` con la secuencia de la decisión 1:
  - `warp` sube a `CHARGE_WARP` en `ACCEL_MS`;
  - `carLift` va a 1 en `LIFT_MS`;
  - `carCharge` va a 1 en `CHARGE_MS`;
  - `warp` va a 1 y `carShot` va de 0 a 1, lineal, durante el disparo;
  - destello de fuerza 1 en `FLASH_IN_MS`;
  - después: `jump(0)` de `carLift`, `carCharge`, `carShot` y `carEntry`, temblor y `onImpact()`;
  - `warp` y `carEntry` frenan con `BRAKE_EASE` en `BRAKE_MS`;
  - `carSide` se elige al azar (−1 o 1) al empezar.

  Tests con temporizadores falsos:
  - con 5 años, `carLift` empieza a moverse en `ACCEL_MS`, `carCharge` en `ACCEL_MS + LIFT_MS`, y `carShot` y el paso de `warp` a 1 en `ACCEL_MS + LIFT_MS + CHARGE_MS`;
  - con 5 y con 25 años hay destello y `onImpact` se llama una vez;
  - al resolverse, `carEntry` vale 1 y los demás valores del coche, 0;
  - `carEntry` y `warp` llevan la misma curva durante la frenada;
  - con movimiento reducido no se mueve nada y no se llama a `onImpact`.
- [x] 1.5 `PlayPage`: la vibración es solo la del destello. Adaptar `PlayPage.test.tsx` (los saltos de pocos puntos ahora también vibran y duran `warpTotal`).

## 2. Coche en `car.ts`

- [x] 2.1 Reescribir `carPose` con las fases de la decisión 3 y borrar `Wander`, `stepWander`, `newWander` y sus constantes. Tests en `car.test.ts`:
  - en crucero (todo a 0 y `entry` 1), igual que ahora;
  - con `lift` 1 y `side` 1, el coche está a la derecha del centro y es más grande que en crucero; con `side` −1, a la izquierda;
  - con `charge` creciente, la vibración crece y no pasa de `CHARGE_SHAKE_PX·scale`; con `shot` > 0 no hay vibración;
  - con `shot` creciente, la escala baja y el centro se acerca al punto de fuga, cada vez menos por paso, hasta que el coche deja de ser visible en `shot` 1;
  - con `entry` 0 queda entero por debajo del borde inferior.
- [x] 2.2 Las partículas del escape caen a `PARTICLE_VY·groundSpeed(warp)` (decisión 2). Test: con `warp` 1 caen `groundSpeed(1) / groundSpeed(0,2)` veces más rápido que con `warp` 0,2, aproximadamente.
- [x] 2.3 Líneas de las ruedas solo en el suelo (decisión 5): ninguna con `lift ≥ 0,25`, y largo 0 si la rueda está por encima del horizonte. Tests de los dos casos.

## 3. Dibujo en `DeLorean.tsx`

- [x] 3.1 Leer `carCharge`, `carShot` y `carSide`, y dejar de leer `carVanish` y el vuelo al azar:
  - escapes encendidos según `charge` y a tope en el disparo;
  - estela de luz solo durante el disparo.

  Adaptar `DeLorean.test.tsx`. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.

## 4. Comprobación en el navegador

- [x] 4.1 Escritorio (1280 × 800), `runWarp(5)`, con fotogramas cada ~250 ms y el ancho del coche con un gancho en `drawImage`:
  - el coche arranca en la carretera mientras las estrellas se estiran;
  - despega a un lado y se ve más grande;
  - vibra al cargar;
  - sale hacia el punto de fuga encogiéndose a la vez que la autopista se apaga;
  - desaparece en el destello;
  - vuelve por abajo frenando y se para cuando acaba la frenada.
- [x] 4.2 Escritorio, `runWarp(60)`: el coche sigue visible dentro del túnel casi hasta el destello y el destello llega antes de 5,9 s.
- [x] 4.3 Móvil (360 × 640), `runWarp(25)`: el coche cargando no se sale de la pantalla.
- [x] 4.4 Con movimiento reducido no hay salto: el coche sigue aparcado y no hay destello.
- [x] 4.5 Grabar los vídeos y las hojas de fotogramas en `.playwright-mcp/capturas/` para que el usuario los revise.

## 5. Rebote, viaje quieto y disparo al horizonte

- [x] 5.1 `scene.ts`: `LIFT_MS` = 700 y `CHARGE_MS` = 500. `carLift` se anima con fotogramas clave `0 → LIFT_AWAY → 1`, y `carShot` de 0 a 1 con ease-in en los últimos `DASH_MS` antes del destello más el propio destello (design.md, decisión 3). Tests en `scene.test.ts`:
  - `carLift` pasa de 1 durante el despegue y acaba en 1;
  - `carShot` sigue en 0 hasta `warpDuration − DASH_MS` y vale 1 en el destello.
- [x] 5.2 `car.ts`: el rebote aleja el coche hacia el punto de fuga; la vibración se apaga con `warp` por encima de `CHARGE_WARP`; `stepRibbon` deriva alejándose del punto de fuga. Tests en `car.test.ts`:
  - con `lift` mayor que 1, el coche es más pequeño y está más cerca del punto de fuga que con 1;
  - con `warp` 1 y `charge` 1 no vibra;
  - los puntos de la estela se alejan del punto de fuga y nunca caen por debajo de su recta.
- [x] 5.3 `DeLorean.tsx`: estela de luz mientras el escenario va a toda velocidad (no solo en el disparo), con la deriva hacia fuera. Adaptar `DeLorean.test.tsx`. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 5.4 En el navegador, con `runWarp(5)` y `runWarp(60)` en escritorio y `runWarp(25)` en móvil:
  - el ancho y la posición del coche muestran el rebote (se aleja un poco y vuelve);
  - el coche se queda quieto durante el viaje;
  - llega al punto de fuga, casi como un punto, en el destello;
  - la estela de los escapes apunta hacia fuera del punto de fuga.

  Volver a grabar los vídeos y las hojas de `.playwright-mcp/capturas/`.

## 6. Despegue en semicírculo y punto lejano

- [x] 6.1 `scene.ts`: quitar `LIFT_AWAY` y animar `carLift` de 0 a 1 con `easeInOut`. Añadir `SHOT_HOLD` y `HOLD_MS`: al empezar el viaje, `carShot` va a `SHOT_HOLD`; el disparo sigue de ahí a 1 (design.md, decisión 3). Tests en `scene.test.ts`:
  - `carLift` nunca pasa de 1;
  - con 60 años, `carShot` vale `SHOT_HOLD` durante el viaje y llega a 1 en el destello.
- [x] 6.2 `car.ts`: quitar el rebote y llevar el despegue por un semicírculo con profundidad `1 + ARC_DEPTH·sin(π·lift)`. Tests en `car.test.ts`:
  - los puntos del despegue están a la misma distancia del centro de la cuerda;
  - el arco va por encima de la cuerda, hacia el lado contrario a `side`;
  - la escala baja hasta la mitad y sube desde ahí, sin pasar de la del sitio de carga;
  - con `shot = SHOT_HOLD`, el coche está más cerca del punto de fuga y más pequeño que en el sitio de carga, pero visible y con al menos 20 px de ancho en escritorio.
- [x] 6.3 En el navegador, con `runWarp(5)` y `runWarp(60)` en escritorio y `runWarp(25)` en móvil, comprobar con la posición y el ancho del coche:
  - el semicírculo (se aleja hasta la mitad y se acerca hasta el sitio de carga, sin pasarse);
  - el punto lejano durante el viaje;
  - la llegada al punto de fuga en el destello.

  Volver a grabar las capturas.

## 7. Despegue en J y eslalon en el punto lejano

- [x] 7.1 `scene.ts`:
  - el despegue empieza en `LIFT_START_MS` (600) y dura `LIFT_MS` (1000), con `LIFT_EASE`;
  - `warpDuration` cuenta desde `LIFT_START_MS`, así que el total no cambia;
  - nuevo `carSway`, que va a 1 al llegar al punto lejano y vuelve a 0 en los `SWAY_OUT_MS` previos al disparo.

  Tests en `scene.test.ts`:
  - el despegue empieza antes de acabar el arranque;
  - con 60 años, el coche se mece del todo y para antes del disparo;
  - con 5 años, se mece algo y también para antes.
- [x] 7.2 `car.ts`: curva en J (bézier) con el alejamiento inicial, inclinación en la curva, y eslalon con acelerones según `sway` (design.md, decisión 3). Tests en `car.test.ts`:
  - sube casi recto al principio y siempre va hacia arriba y hacia su lado, sin pasarse;
  - se ladea hacia su lado a mitad de la curva y llega inclinado hacia el centro;
  - la escala baja un poco al principio (a 0,75–0,95) y desde ahí solo sube;
  - con `sway` 1, el eslalon llega a un ancho de coche a cada lado y se ladea hacia donde va, y los acelerones no pasan de ±8 %.
- [x] 7.3 En el navegador, con `runWarp(5)` y `runWarp(60)` en escritorio y `runWarp(25)` en móvil, comprobar con la posición y el ancho del coche:
  - la J (sube recto, se aleja un poco al principio, gira y crece hasta su sitio sin pasarse);
  - el eslalon con acelerones en el punto lejano;
  - que deja de mecerse antes del disparo.

  Volver a grabar las capturas.

## 8. Arranque más largo y autopista a la velocidad de las estrellas

- [x] 8.1 `scene.ts`:
  - `ACCEL_MS` = 1600 con `easeIn` y `LIFT_START_MS` = 1400: el coche corre por la carretera antes de despegar;
  - `WARP_BOOST` = 60 y `ROAD_ROW` (la separación de filas de NeonRoad) pasa a `scene.ts`.

  Tests en `scene.test.ts`:
  - el salto dura de 3,4 a 6,7 s (`warpDuration(14)` = 4450);
  - el despegue empieza a 1,2 s o más, con `warp` por encima del 70 % de `CHARGE_WARP`;
  - a `CHARGE_WARP`, el borde inferior de la autopista va a entre 0,8 y 1,25 veces la velocidad de una estrella media a su altura.
- [x] 8.2 En el navegador (escritorio con 5 y 60 años, móvil con 25), comprobar:
  - el coche despega a unos 1,4 s;
  - la autopista avanza a unos 360 px/s en su borde mientras el coche carga.

  Volver a grabar las capturas.

## 9. Flotar en el punto lejano

- [x] 9.1 `car.ts`: con `sway`, el coche sube y baja en un ocho tumbado con el eslalon y flota con un periodo que no encaja con él (design.md, decisión 3). Test en `car.test.ts`: sube y baja más de 0,3 anchos y nunca más de 0,48; sin `sway`, la altura no cambia.
- [x] 9.2 En el navegador, con `runWarp(60)` en escritorio, el coche flota unos 33 px en vertical además del eslalon, y deja de hacerlo antes del disparo. Volver a grabar las capturas.
