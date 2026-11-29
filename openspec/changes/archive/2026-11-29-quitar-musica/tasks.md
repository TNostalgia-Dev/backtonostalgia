# Tasks

## 1. Quitar la música del motor y de las pantallas

- [x] 1.1 En `src/audio/engine.ts`, dejar `AudioSettings` como `{ effects: boolean }`; quitar `musicBus`, `MUSIC_VOLUME`, el secuenciador (`scheduleMusic`, `startScheduler`, `stopScheduler`, `musicWanted`, `nextStep`, `nextTime`, `SCHEDULER_INTERVAL_MS`, `LOOKAHEAD_S`), el parámetro `pattern` y los métodos `startMusic`/`stopMusic` de `AudioEngine`; actualizar el comentario de cabecera (un solo bus, el de efectos) (design.md, decisión 3)
- [x] 1.2 Borrar `src/audio/music.ts`; quitar `useMusic` de `src/audio/audioContext.ts` y sus llamadas e imports de `src/pages/HomePage.tsx` y `src/pages/ResultsPage.tsx`; quitar `startMusic`/`stopMusic` de `src/test/fakeAudioEngine.ts`
- [x] 1.3 En `src/audio/engine.test.ts`, quitar el import de `./music`, el bloque `describe('música')` y las llamadas a `startMusic`; ajustar `setup` a `{ effects: true }` y el test de buses a un único bus de efectos conectado a la salida (las envolventes empiezan en `fake.gains[1]`); en `src/pages/PlayPage.audio.test.tsx`, quitar "durante la pregunta no hay música"; verificar que `npm test -- src/audio src/pages/PlayPage.audio.test.tsx` pasa
- [x] 1.4 Verificar con `grep -rniE "music|músic" src` que no queda ninguna referencia a la música en el código, y que `npm run typecheck` y `npm run lint` pasan

## 2. Un único interruptor "Sonido"

- [x] 2.1 En `src/audio/settings.ts`, dejar `DEFAULT_AUDIO_SETTINGS` en `{ effects: true }` y que `loadAudioSettings` solo lea `effects`, ignorando un `music` guardado; en `src/audio/settings.test.ts`, adaptar los casos a `{ effects }` y añadir que `{"effects":true,"music":false}` se carga como `{ effects: true }` y que `{"effects":false,"music":true}` se carga como `{ effects: false }`; verificar que `npm test -- src/audio/settings.test.ts` pasa
- [x] 2.2 En `src/audio/AudioControls.tsx`, mostrar un solo botón con el icono del altavoz, `aria-label="Sonido"`, `aria-pressed` y `title` "Sonido: activado" o "Sonido: silenciado"; quitar el icono de la nota, `Channel`, `LABELS` y el `role="group"`, y conservar la píldora de cristal y sus medidas (design.md, decisión 2)
- [x] 2.3 En `src/audio/AudioProvider.test.tsx`, sustituir "efectos y música se activan y desactivan por separado" por un test que compruebe que hay un único botón "Sonido" (y ninguno "Música" ni "Efectos"), que alterna `aria-pressed` y llama a `engine.setSettings({ effects: false })`; adaptar "recuerda la elección al volver otro día" al botón "Sonido" (`localStorage` guarda `{"effects":false}`); añadir que con `{"effects":true,"music":false}` guardado el botón aparece activado; quitar "la portada pide música y al empezar a jugar se detiene"; en `src/pages/AccountPage.test.tsx`, cambiar el valor de ejemplo de `bn:audio` a `{"effects":false}`; verificar que `npm test` pasa entero
- [x] 2.4 Actualizar la documentación: en `PRODUCT.md`, "Audio" pasa a efectos sintetizados con Web Audio API y un interruptor "Sonido"; en `DESIGN.md` (Navigation, "Sonido"), la píldora tiene un solo botón circular con el icono del altavoz y el nombre accesible "Sonido"; en `.impeccable/design.json`, la descripción y el HTML de ejemplo de los interruptores pasan a un solo botón "Sonido", sin el `role="group"`; verificar con `grep -niE "músic|music" PRODUCT.md DESIGN.md .impeccable/design.json` que no queda ninguna mención

## 3. Verificación en el navegador

- [x] 3.1 Con playwright-cli (skill verificar-en-navegador) en la app de desarrollo: abrir `/` -> en la cabecera hay un único botón "Sonido" con `aria-pressed="true"` y no existe ningún botón "Música" ni "Efectos"; pulsarlo -> `aria-pressed="false"` y `eval "localStorage.getItem('bn:audio')"` devuelve `{"effects":false}`; recargar -> sigue en `false`
- [x] 3.2 Con playwright-cli: hacer `eval "localStorage.setItem('bn:audio', JSON.stringify({effects:true,music:false}))"` y recargar `/` -> el botón "Sonido" aparece con `aria-pressed="true"`; `console error` sin errores
- [x] 3.3 Con playwright-cli, a 1600 px y a 360 px de ancho: abrir `/` -> el botón "Sonido" está arriba a la derecha, junto al borde derecho de la ventana y sin desbordar; guardar una captura de cada ancho en el scratchpad y revisarla (escenarios de "Posición de los controles de audio")

## Workflow follow-up

- Al archivar, actualizar el `Purpose` de `openspec/specs/game-audio/spec.md` para que hable solo de los efectos de sonido y del interruptor "Sonido", sin la música (un delta no puede cambiarlo).
