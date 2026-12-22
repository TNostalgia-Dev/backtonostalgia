# Tasks

## 1. Partitura del coche

- [x] 1.1 Crear `src/audio/carSounds.ts` con `Curve`, `Layer`, `travelScore(years, reducedMotion)` y `hopScore(brakeAt)` según design.md, decisiones 1 y 2, con los tiempos sacados de las constantes de `scene.ts` (exportar las que falten, sin cambiar sus valores). Tests en `src/audio/carSounds.test.ts`:
  - `travelScore`: hay una capa que empieza en el destello, entre `warpDuration(years)` y su pico (`+ FLASH_IN_MS`, el estallido); ninguna capa acaba después de `warpTotal(years)`; el túnel dura más con 40 años que con 5; alguna capa empieza en 0 y alguna en `LIFT_START_MS`;
  - con `reducedMotion`, todas las capas empiezan en 0 y ninguna dura más de 2 s;
  - `hopScore`: todo acaba en `HOP_UP_MS + HOP_DOWN_MS + LAND_MS` o antes; hay una capa que empieza en `HOP_UP_MS + HOP_DOWN_MS` (el golpe) y otra en `HOP_UP_MS + HOP_DOWN_MS · (1 − brakeAt)` (la frenada);
  - en todas las capas, `at < until`, las curvas van en orden de tiempo dentro de `[at, until]` y la de volumen empieza y acaba en 0; las de ruido no llevan `freq`.

  Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.

## 2. Motor: síntesis de capas y sonido del coche

- [x] 2.1 Ampliar `src/test/fakeAudioContext.ts` con `createBuffer`, `createBufferSource`, `createBiquadFilter`, `sampleRate` y `cancelScheduledValues`/`linearRampToValueAtTime` en los parámetros, registrando los nodos creados. Añadir `playCar` a `src/test/fakeAudioEngine.ts`. Verificar que `pnpm test` sigue en verde.
- [x] 2.2 `engine.ts`: buffer de ruido de 2 s creado una vez en `unlock`, y `playCar(score)` según design.md, decisiones 1 y 3, con la constante `CAR_VOLUME`. Añadirlo a `AudioEngine`, a `AudioState` (`audioContext.ts`, mudo sin proveedor) y a `AudioProvider`. Tests en `engine.test.ts`:
  - una capa de oscilador crea un oscilador del tipo pedido que arranca en `currentTime + at` y para en `until`, con su curva de frecuencia programada;
  - una capa de ruido usa una fuente de buffer en bucle; con `filter`, pasa por un filtro del tipo pedido; con `tremolo`, crea un LFO a esos Hz;
  - sin `unlock` o con `effects: false`, no crea ninguna fuente;
  - un segundo `playCar` lleva a 0 el volumen del primero en `HOP_CUT_MS` y para sus fuentes;
  - apagar "Sonido" con un `playCar` sonando pone el bus de efectos a 0.

  Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.

## 3. Viaje y vuelo

- [x] 3.1 `PlayPage.tsx`: en `warpNow`, cambiar `playEffect('travel')` por `playCar(travelScore(reveal.points, prefersReducedMotion()))`. Quitar `travel` de `EffectName` y de `EFFECTS` (`effects.ts`) y sus referencias en tests. Actualizar `PlayPage.audio.test.tsx`: tras "Viajar" con respuestas se llama a `playCar` con `travelScore` de esos puntos; sin respuestas no se llama. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 3.2 `DeLorean.tsx`: al pulsar el coche, si vuela (`flies`), llamar a `playCar(hopScore(brakeAt))` con el mismo `brakeAt` que se pasa a `runHop`, leyendo `playCar` de `useAudio()` mediante una ref (design.md, decisión 4). Test en el test de `DeLorean` con un `AudioProvider` y `fakeAudioEngine`: un toque en el coche en crucero llama una vez a `playCar`; un toque fuera del coche no lo llama. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.

## 4. Comprobación en el navegador (visible, para que el usuario escuche)

Con la skill verificar-en-navegador. La sesión se abre **con el navegador visible** y **sin silenciar el audio**: Playwright lanza Chromium con `--mute-audio` por defecto, así que hay que lanzarlo con `launchOptions.ignoreDefaultArgs: ['--mute-audio']` (archivo de configuración de playwright-cli o script propio de Playwright). Avisar al usuario antes de cada sonido. Con un script de inicio (`addInitScript`), envolver `start` de `OscillatorNode` y `AudioBufferSourceNode` para anotar en `window.__starts` el instante del reloj de audio, el `when` y el tipo de cada fuente.

- [x] 4.1 Portada a 1440 × 900: abrir `/` → antes de tocar nada, `window.__starts` está vacío. Pulsar el centro del coche →
  - `window.__starts` recibe fuentes con `when` entre 0 y 2,9 s después del toque, y alguna hacia los 2,6 s (el golpe);
  - `console error` sin errores.

  Preguntar al usuario si se oye el vuelo y cómo le suena.
- [x] 4.2 Como jugador anónimo nuevo, en un solo script: "Jugar", responder la pregunta 1 y pulsar "Viajar" cuando se revele →
  - `window.__starts` tiene fuentes que empiezan con el arranque y una (`sine`, el estallido) con `when` a `warpDuration(puntos)` ± 0,1 s del inicio;
  - `console error` sin errores.

  Preguntar al usuario si se oye el viaje y si el estallido coincide con el destello.
- [x] 4.3 Desactivar "Sonido" (el botón con nombre accesible "Sonido" pasa a no pulsado) y pulsar el coche → el coche vuela y no se añade ninguna fuente a `window.__starts`. Volver a activarlo.
- [x] 4.4 Ajustar con el usuario, escuchando, `CAR_VOLUME` y las voces de la partitura. Tras cada ajuste, `pnpm test` en verde. Anotar en design.md lo que cambie respecto a la decisión 2.

## 5. Efectos de la interfaz con cuerpo

- [x] 5.1 `effects.ts` y `engine.ts`: `EFFECTS` como `Layer[]` con `voice`, `sparkle` y `echo` (design.md, decisión 6); eco común creado en `unlock`; `playEffect(name, step)` con transposición y sin `delay`; nuevos `count`, `go` y `star`; se quita `playNote`. Tests en `engine.test.ts`: un efecto crea las fuentes de sus capas conectadas al bus; con `step` 12 las frecuencias se doblan; una capa con `echo` también va al eco; sin sonido no crea nada; cada rareza sigue teniendo un sonido distinto; `go` dura más que `count` y es más agudo. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 5.2 `QuestionStage.tsx`: `count` en cada número de la lectura y `go` al acabar, solo si se vio la lectura; `accepted` con `step = min(aciertos previos, 12)`. Tests (en `PlayPage.audio.test.tsx` o `QuestionStage`): una pregunta nueva toca `count` tres veces y luego `go`; volver a una pregunta abierta tras recargar no toca ninguno; tres aciertos tocan `accepted` con `step` 0, 1 y 2. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.
- [x] 5.3 `StarReveal.tsx` y `PlayPage.tsx`: `onStar(i)` por cada estrella normal encendida por su temporizador y `star` con el grado pentatónico i. Tests: un revelado con tres respuestas toca `star` dos veces (pasos 0 y 2) y después el sonido de la rareza; con Enter a mitad no toca más `star`; al recargar en el revelado no toca ninguno. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm test`.

## 6. Comprobación en el navegador de la interfaz (visible, para que el usuario escuche)

Misma sesión y mismo registro de fuentes que el grupo 4.

- [x] 6.1 Empezar una partida nueva → en `window.__starts`, fuentes en tres momentos separados ~1 s durante la lectura y otra al acabarla. Aceptar tres respuestas → las fuentes de cada acierto tienen la frecuencia del anterior × 2^(1/12) (± 1 %) en su primera nota. Al revelarse, fuentes de los destellos antes de las de la mejor rareza. `console error` sin errores. Preguntar al usuario cómo suenan la cuenta, los aciertos y el revelado, y ajustar con él.

## Workflow follow-up

- Archivar el cambio con `/opsx:archive` cuando el usuario dé el visto bueno al sonido.
