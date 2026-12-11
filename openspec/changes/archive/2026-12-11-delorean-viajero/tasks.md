# Tasks

## 1. Coreografía del salto en `scene.ts`

- [x] 1.1 Añadir a `src/layout/scene.ts` los `MotionValue` globales `carLift`, `carEntry` (empieza en 1), `carVanish` y `shake`, y `isLongJump(years)` = `flashStrength(years) > 0` (design.md, decisiones 2 y 3). Ponerlos a su valor de crucero en el `afterEach` de `src/test/setup.ts`, como `warp`. Test en `scene.test.ts`: `isLongJump(5)` es falso, y `isLongJump(12)` e `isLongJump(25)` son verdaderos.
- [x] 1.2 Cambiar la firma a `runWarp(years, { onBrake, onImpact })` y adaptar las llamadas de `PlayPage` y los tests de `onBrake`.
  - **Salto largo:** animar `carLift` a 1 durante la aceleración; en el destello, animar `carVanish` a 1 durante `FLASH_IN_MS` y después `jump(0)` de `carLift`, `carEntry` y `carVanish`, temblor fuerte y `onImpact('flash')`; durante la frenada, animar `carEntry` a 1, y dejar `carEntry = 1` y `carLift = 0` al resolverse.
  - **Salto corto:** no tocar `carLift`; al acabar la frenada, temblor suave y `onImpact('settle')`.

  Tests con temporizadores falsos en `scene.test.ts`:
  - con 25 años, justo tras el destello `carLift` y `carEntry` valen 0 y `onImpact` se llama una vez con `'flash'`; al resolverse, `carEntry` vale 1 y `carLift` 0;
  - con 5 años, `carLift` se queda en 0 y `onImpact` se llama una vez con `'settle'`, tras `warpTotal(5)`;
  - con movimiento reducido no se llama a `onImpact`.
- [x] 1.3 Implementar `shakeScene(amplitudePx, ms)`: anima `shake` desde la amplitud hasta 0 y expone `sceneX`/`sceneY` con un desplazamiento al azar de ±`shake` en cada actualización (design.md, decisión 7; 6 px y ~800 ms en el destello, 3 px y ~250 ms en el salto corto). Test: con el azar inyectado, el desplazamiento nunca supera la amplitud y vale 0 al acabar la duración.

## 2. Pose, estela y dibujo del coche

- [x] 2.1 Crear `src/layout/car.ts` con `carPose(input)`, `cruiseJolt(time)` (traqueteo ocasional en crucero) y `stepWander(state, dtMs, w, h, lift, random)` (design.md, decisión 4). Tests en `car.test.ts`:
  - en crucero (`warp` 0, `carLift` 0, `carEntry` 1), el coche está centrado en horizontal, entre el horizonte y el borde inferior, y sin inclinación apreciable;
  - con `carLift` 1, su centro está a ~0,45 del alto y con escala mayor que en crucero;
  - con `carLift` 0 el vuelo no lo desplaza más de 2 px;
  - con `carLift` 1, x cambia de lado a lo largo de un ciclo y la inclinación tiene el signo del movimiento;
  - con `carEntry` 0 queda entero por debajo del borde inferior;
  - con `carVanish` 1 su escala es casi 0 y su brillo, mayor que en crucero;
  - `stepWander` va siempre a la misma velocidad, gira con suavidad (el giro cambia poco a poco, sin tirones, y la inclinación no salta), nunca va en línea recta, se queda alrededor del centro, no repite un ritmo fijo y en la carretera vuelve al centro con un rumbo nuevo;
  - volando, el coche se hace más pequeño poco a poco sin desaparecer;
  - las partículas del tubo se cortan al despegar (`trailWarp`) y la estela de luz en vuelo (`stepRibbon`) sigue el recorrido y se apaga en 380 ms.
- [x] 2.2 Añadir a `car.ts` la estela: `stepTrail(particles, dtMs, warp, emitters, random)` (design.md, decisión 5). Tests: con `warp` 0 no nace ninguna partícula; con `warp` 1 nunca hay más de 200; una partícula desaparece al pasar su vida.
- [x] 2.3 Dibujar el coche con la ilustración `public/delorean.webp` (recortada y reducida desde `docs/delorean-original.png`) en una caja de 100 × 68, con halo `shadowBlur` en `--color-accent` y la estela desde los escapes, los bloques rectangulares de encima de los pilotos (design.md, decisión 6). Precachear `.webp` en el PWA. Verificar con `pnpm typecheck` y `pnpm lint`. El aspecto se revisa en la tarea 5.1.
- [x] 2.4 Crear `src/layout/DeLorean.tsx` con el esqueleto de `NeonRoad` (design.md, decisión 1):
  - canvas a pantalla completa con `aria-hidden="true"` y sin eventos de puntero;
  - bucle que lee `warp`, `carLift`, `carEntry` y `carVanish`, aplica `carPose`, `stepTrail`, `wheelStreaks` (estelas finas de las ruedas en el salto corto) y `stepHeat`, `fireTracks` y `stepFlames` (fuego residual en el suelo tras el destello), con tests en `car.test.ts`, y se pausa con la pestaña oculta;
  - con movimiento reducido, un solo fotograma en el sitio de crucero, repintado al cambiar el tamaño o `data-era`.

  Verificar con `pnpm test`: en jsdom, `getContext` es `null` y la app sigue renderizando sin errores.

## 3. Capa de fondo que tiembla

- [x] 3.1 En `Layout`, envolver `Starfield`, `NeonRoad` y `DeLorean` en un `motion.div` con clase `scene` y `aria-hidden="true"`, con `style={{ x: sceneX, y: sceneY }}`. En `src/index.css`, `.scene`: fijo, `inset: 0`, `z-index: -1`, sin eventos de puntero; las capas conservan su orden. `.warp-flash` queda fuera. Test en `App.test.tsx`: en la portada hay un único `.scene` con `aria-hidden` y contiene los canvas del fondo. Verificar `pnpm test` y `pnpm build`.

## 4. Vibración

- [x] 4.1 En `PlayPage`, pasar `onImpact` a `runWarp` (design.md, decisión 8): si `settings.effects` está activado y existe `navigator.vibrate`, vibrar dentro de un `try`, con `[70, 40, 140]` en `'flash'` y `[40]` en `'settle'`. Tests en `PlayPage.audio.test.tsx` (que ya monta el proveedor de audio), con `navigator.vibrate` simulado y el reloj falso de los tests del salto:
  - "Viajar" tras 25 puntos con el sonido activado vibra con `[70, 40, 140]`;
  - con el sonido desactivado no vibra;
  - sin `navigator.vibrate`, la pregunta 2 empieza igual;
  - una pregunta sin respuestas no vibra.
- [x] 4.2 Actualizar DESIGN.md:
  - en "El cielo y la cuadrícula", la capa `.scene` y el canvas del coche;
  - en "Movimiento del escenario", el coche en crucero, el acelerón del salto corto, el vuelo al azar del salto largo, la desaparición en el destello, la entrada por abajo, el temblor solo del fondo y la vibración ligada a "Sonido".

  Corregir de paso "unos 11 años" por 12. Verificar que DESIGN.md menciona `.scene` y que no queda "unos 11 años".

## 5. Comprobación en el navegador

Con playwright-cli contra `pnpm dev` (skill verificar-en-navegador). Los saltos se fuerzan desde la consola con `const s = await import('/src/layout/scene.ts'); s.runWarp(N, {})`, que comparte el módulo con la app.

- [x] 5.1 Abrir `/` a 1280 × 800 → se ve el coche en la autopista, centrado y por debajo del horizonte, con el letrero y "Jugar" por delante. Pulsar "Jugar" justo encima del coche → la ruta pasa a `/jugar`. Repetir a 360 × 640 y en `/estadisticas`. Aportar capturas.
- [x] 5.2 En `/`, forzar `runWarp(25, {})` y hacer capturas a ~1,2 s, ~3 s, justo tras el destello, a mitad de la frenada y al resolverse. Resultado esperado, en este orden:
  - el coche se levanta;
  - vaga al azar e inclinado cerca del centro;
  - no se ve tras el destello;
  - entra desde el borde inferior;
  - acaba en su sitio de crucero.

  En el destello, el `transform` de `.scene` no es nulo y el del `header` sí.
- [x] 5.3 En `/`, forzar `runWarp(5, {})` → durante todo el salto el coche queda por debajo del horizonte, con estela, y al acabar el `transform` de `.scene` deja de ser nulo durante menos de medio segundo. Repetir con `runWarp(12, {})` y revisar en capturas seguidas que la desaparición con el destello débil no se ve como un corte seco (riesgo de design.md).
- [x] 5.4 Jugar como jugador anónimo hasta el revelado de la pregunta 1. Simular `navigator.vibrate` desde la consola para registrar las llamadas y pulsar "Viajar" → el coche está en su sitio de crucero antes de que aparezca "Empieza en" de la pregunta 2, y hay una llamada a `vibrate`. Desactivar "Sonido" y repetir en la pregunta 2 → ninguna llamada. Si el contenido de dev no permite una pregunta con respuestas, decirlo y dar por buenas las comprobaciones 5.2 y 5.3 junto con los tests de 4.1.
- [x] 5.5 Emular `prefers-reduced-motion: reduce`, abrir `/` y forzar `runWarp(25, {})` → el coche sigue quieto en su sitio y el `transform` de `.scene` es nulo en todo momento. Aportar captura.
