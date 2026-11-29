# Proposal

## Why

La música de fondo de la portada y de la pantalla final no aporta lo suficiente al juego, y el audio debe quedarse solo con los efectos de sonido. Con un único tipo de sonido, tener dos interruptores ("Efectos" y "Música") ya no tiene sentido: basta con uno, llamado "Sonido".

## What Changes

- **BREAKING (UX)**: se elimina la música de fondo. La portada y la pantalla final dejan de sonar al montarse. Solo quedan los efectos de sonido, que no cambian.
- Se elimina por completo el código de la música: el tema chiptune, el bus de música del motor de audio, el secuenciador y el hook que la pedía en la portada y en los resultados.
- **BREAKING (UX)**: los controles de audio pasan de dos botones ("Efectos" y "Música") a uno solo, con el icono del altavoz y el nombre accesible "Sonido", que activa o silencia todos los sonidos del juego.
- El ajuste guardado en el navegador conserva la elección de efectos de cada jugador. Si un jugador tenía los efectos activados y la música silenciada, el sonido sigue activado. El valor `music` que ya esté guardado se ignora.
- La documentación de producto y de diseño (`PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`) deja de mencionar la música.

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `game-audio`: se eliminan los requisitos "Música de fondo" y "Controles de audio" (dos interruptores separados); se añade "Interruptor de sonido" (uno solo, "Sonido"); los escenarios de "Posición de los controles de audio" dejan de hablar de efectos y música.

## Impact

- `src/audio/music.ts`: se borra.
- `src/audio/engine.ts`: sin bus de música, sin secuenciador, sin `startMusic`/`stopMusic`; `AudioSettings` se queda solo con `effects`.
- `src/audio/audioContext.ts`: se elimina `useMusic`.
- `src/pages/HomePage.tsx` y `src/pages/ResultsPage.tsx`: dejan de llamar a `useMusic`.
- `src/audio/settings.ts`: el valor por defecto y la lectura solo tratan `effects`.
- `src/audio/AudioControls.tsx`: un solo botón "Sonido".
- Tests: `src/audio/engine.test.ts`, `src/audio/AudioProvider.test.tsx`, `src/audio/settings.test.ts`, `src/pages/PlayPage.audio.test.tsx`, `src/pages/AccountPage.test.tsx` y `src/test/fakeAudioEngine.ts`.
- Documentación: `PRODUCT.md`, `DESIGN.md`, `.impeccable/design.json`.
- Relación con `letrero-neon-tubos-fundidos` (en curso): ese cambio coloca el botón "Inicio" a la izquierda de los controles de audio y añade efectos nuevos. Los dos cambios son compatibles: los controles siguen en el mismo sitio y con el mismo alto, y los efectos nuevos dependen del mismo ajuste.
- Sin cambios en la base de datos, en la API ni en las dependencias.
