# Tasks

## 1. Altura, tiempos y frenada

- [x] 1.1 `scene.ts`: `HOP_HEIGHT` = 0,17 (fracción, al principio 0,25 del alto de la ventana), `HOP_UP_MS` = 1500, `HOP_ROLL_MS` = 800, `HOP_DOWN_MS` = 1100 y `HOP_BRAKE_CARS` = 0,5; quitar `HOP_BRAKE_AT`. `runHop` recibe `brakeAt` y baja con `[1, brakeAt, 0]` en `times` `[0, 1 − brakeAt, 1]` (design.md, decisiones 1-3). Actualizar los comentarios de `carHop` y del vuelo. Adaptar `scene.test.ts` con temporizadores falsos y un `brakeAt` de prueba (p. ej. 0,2):
  - a los 700 ms `carRoll` vale 0 y a los 1000 ms ya se mueve;
  - a los 1500 ms `carHop` vale 1 y `|carRoll|` 2π;
  - en la bajada cae menos en sus primeros 150 ms que en los 150 siguientes;
  - al `1 − brakeAt` de la bajada, `carHop` vale ~`brakeAt`;
  - a los 2600 ms `carHop` vale 0, y el traqueteo, el reposo, el corte y `hopReady` siguen como antes.
- [x] 1.2 `car.ts`: `carPose` resta `hop · HOP_HEIGHT · h`; nueva `hopBrakeAt(w, h)` = `min(0,5, HOP_BRAKE_CARS · carWidth(w) / (HOP_HEIGHT · h))`; `hopJets` recibe `brakeAt` en lugar de usar `HOP_BRAKE_AT`. Tests en `car.test.ts`:
  - con `hop` 1 y `h` 900, la `y` sube exactamente 153 px y `x`, `width` y `scale` no cambian;
  - `hopBrakeAt(1440, 900)` ≈ 42 / 153 y `hopBrakeAt` de una ventana muy baja no pasa de 0,5;
  - cayendo, `down` vale 0 por encima de `brakeAt` y 1 por debajo, con dos `brakeAt` distintos;
  - los demás tests de `hopJets` pasan con el nuevo parámetro.
- [x] 1.3 `DeLorean.tsx`: calcular `hopBrakeAt(w, h)` y pasarlo a `runHop` al pulsar y a `hopJets` en cada fotograma. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`: todo en verde.

## 2. Vapor y llamas a ras del suelo

- [x] 2.1 `car.ts`: `stepVapor(particles, dt, jets, groundY, random)` lleva al suelo las partículas que lo pasan y convierte su velocidad hacia abajo en horizontal, con el signo de su `vx` o al azar si es 0 (`GROUND_SPREAD`, design.md, decisión 5). Tests en `car.test.ts`:
  - con un chorro hacia abajo en el suelo, tras muchos pasos ninguna partícula tiene `y > groundY`;
  - las que llegan al suelo tienen `vy` 0 y `|vx|` mayor que antes del choque;
  - hay partículas a los dos lados del chorro;
  - un chorro hacia arriba no se ve afectado;
  - los tests de `MAX_VAPOR` y de vida siguen pasando.
- [x] 2.2 `DeLorean.tsx`: `groundY = cruiseBox(w, h).bottom`, pasado a `stepVapor`; `drawVapor` y `drawJets` dentro de un recorte a `(0, 0, w, groundY)` (decisiones 4 y 6). Test en `DeLorean.test.tsx`: con `carHop` animándose, los fotogramas llaman a `clip` y se dibujan sin errores. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`: todo en verde.

## 3. Comprobación en el navegador

Con la skill verificar-en-navegador y un gancho en `translate` del contexto del canvas `.scene-car` que anote la `y` del coche en cada fotograma. Antes de cada toque, comprobar con `document.elementFromPoint` que en el centro del coche no hay botón, enlace ni contenido.

- [x] 3.1 Portada en 1440 × 900: pulsar el centro del coche →
  - la `y` del coche sube unos 153 px y vuelve a su sitio hacia los 2,6 s;
  - en lo más alto, el borde superior de la caja del coche (más media diagonal, por el giro) queda por debajo del `getBoundingClientRect().bottom` del lema "cuanto más rara la respuesta, más atrás viajas";
  - capturas en `.playwright-mcp/capturas/` en ~100 ms y en el aterrizaje: el vapor se abre a los lados a la altura de las ruedas y no hay nada blanco ni azul por debajo de ellas.
- [x] 3.2 Misma comprobación de altura frente al texto de arriba en 1366 × 768 y 390 × 844. En 844 × 390 el lema ya tapa el coche aparcado (fuera de este cambio): comprobar solo que un toque ahí no lo hace volar.
- [x] 3.3 La cuenta atrás del próximo reto (reto ya completado) depende del estado del día en el servidor y no se puede preparar desde la interfaz sin jugar el reto entero. Si la cuenta atrás está a la vista en la sesión de prueba, repetir con ella la comprobación de 3.1; si no, comparar su alto con el del lema en la captura de un test de `HomePage` o decir que no se ha podido verificar.
- [x] 3.4 /jugar en 360 × 640, con una pregunta abierta: pulsar el coche fuera del dock → vuela, el texto de la pregunta sigue igual y en la captura se sigue leyendo.
- [x] 3.5 Revisar a ojo, en las capturas de 3.1, si la subida, la caída y la frenada resultan naturales. Si no, ajustar `HOP_UP_MS`, `HOP_DOWN_MS`, `HOP_BRAKE_CARS` o `GROUND_SPREAD`, volver a pasar `pnpm test` y anotar los valores finales en design.md.

## 4. Empujón, caída y chorros (ajuste tras verlo)

- [x] 4.1 `scene.ts`: subida con `1 − (1 − t)³` y bajada con `t³` hasta `brakeAt` y `1 − (1 − t)³` desde ahí; `HOP_BRAKE_CARS` = 0,8 (design.md, decisiones 2 y 3). `car.ts`: los chorros de abajo de la subida se apagan al llegar a `TAKEOFF_HOP` (0,35). Tests:
  - en `scene.test.ts`, en los primeros 150 ms sube más de un cuarto y cada tramo de 150 ms siguiente sube menos que el anterior;
  - en `car.test.ts`, subiendo, `down` baja de 0,1 a 0,2 y vale 0 desde 0,4; `hopBrakeAt(1440, 900)` ≈ 0,8 · 84 / 153.

  Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 4.2 En el navegador, en la portada a 1440 × 900, con ganchos en `drawImage` y `createLinearGradient` del canvas del coche, muestreando cada ~100 ms:
  - la subida avanza cada vez menos por muestra hasta pararse a ~153 px;
  - las llamas de despegue se apagan antes de ~300 ms (a ~80 px) y entre ~700 y ~1500 ms solo están las dos del giro;
  - la bajada avanza cada vez más por muestra hasta que se encienden las llamas, a ~65 px del suelo, y frena hasta tocarlo hacia los 2,5 s.
- [x] 4.3 `car.ts`: los chorros del giro van a tope al empezar la vuelta y se apagan al llegar a `ROLL_PUSH` (un cuarto de vuelta); `hopJets` deja de recibir la velocidad de giro (design.md, decisión 2). Tests en `car.test.ts`: con `roll` 0,01, `|spin|` > 0,99 y con su signo; con `roll` 1, menos que con 0,5; con `ROLL_PUSH` o media vuelta, 0. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 4.4 En el navegador, en la portada a 1440 × 900, con el muestreo de 4.2: las dos llamas del giro salen desde ~700 ms y se apagan antes de ~1000 ms; desde ahí no hay ninguna hasta la frenada de la bajada.
- [x] 4.5 `car.ts`: en el último `ROLL_PUSH` de la vuelta, `spin` lleva el signo contrario a `roll` y crece hasta 1 al acabar: frenan el giro los chorros opuestos (design.md, decisión 2). Tests en `car.test.ts`: cerca de 2π, `spin` < −0,99 (y > 0,99 girando al otro lado) y más fuerte cuanto más cerca del final; a tres cuartos de vuelta, 0; girando a la derecha, `hopJetList` da los mismos chorros que con `spin` −1. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`; en el navegador, con el muestreo de 4.2, dos llamas de ~700 a ~950 ms, ninguna a media vuelta y dos de nuevo de ~1300 a ~1450 ms.
