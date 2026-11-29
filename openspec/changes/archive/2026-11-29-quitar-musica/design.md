# Design

## Context

El motor de audio (`src/audio/engine.ts`) crea un único `AudioContext` con dos buses, uno de efectos y otro de música. La música es un secuenciador que programa por adelantado las notas de un patrón (`src/audio/music.ts`). La portada y los resultados la piden con `useMusic()`. El ajuste del jugador se guarda en `localStorage` con la clave `bn:audio`, como `{"effects":boolean,"music":boolean}`. Los controles (`src/audio/AudioControls.tsx`) son una píldora de cristal con dos botones dentro de un `role="group"` llamado "Sonido".

El cambio en curso `letrero-neon-tubos-fundidos` pone un botón "Inicio" a la izquierda de esos controles y añade efectos nuevos, que suenan cuando `effects` está activado.

## Goals / Non-Goals

**Goals:**
- Que no quede código muerto de música: ni bus, ni secuenciador, ni patrón, ni hook.
- Que el ajuste ya guardado de cada jugador siga valiendo sin migrarlo.
- Que la cabecera no cambie de alto ni de sitio, para no chocar con `letrero-neon-tubos-fundidos`.

**Non-Goals:**
- Cambiar los efectos, su volumen o cuándo suenan.
- Cambiar el desbloqueo del audio en la primera interacción.

## Decisions

### 1. El ajuste sigue llamándose `effects` dentro de la misma clave

`AudioSettings` pasa a ser `{ effects: boolean }`, y la clave de `localStorage` sigue siendo `bn:audio`. `loadAudioSettings` ya lee cada campo por separado, así que un `music` guardado se ignora sin hacer nada más, y `saveAudioSettings` escribe `{"effects":…}` la próxima vez que el jugador toque el interruptor.

- *Alternativa*: renombrar el campo a `enabled` o `sound`. Se descarta porque obligaría a migrar los datos guardados, o los jugadores que silenciaron los efectos volverían a oírlos, a cambio de un nombre interno algo más claro. Lo que ve el jugador ("Sonido") ya no depende del nombre interno.

### 2. Un solo botón dentro de la misma píldora

`AudioControls` muestra un único botón con el icono del altavoz, `aria-label="Sonido"`, `aria-pressed` y `title` "Sonido: activado" o "Sonido: silenciado". Se quita el `role="group"`, porque un grupo con un solo control no le dice nada al lector de pantalla. La píldora de cristal (borde, fondo, desenfoque y relleno) se queda igual, con un solo botón dentro, para que el control conserve el alto y la posición de ahora.

- *Alternativa*: dejar el botón suelto, sin píldora. Se descarta porque cambiaría las medidas del control junto al que se coloca el botón "Inicio" del otro cambio, y la píldora es la pieza descrita en el sistema de diseño.

### 3. El motor se simplifica, sin quedarse solo con un interruptor general

Se quitan `musicBus`, `MUSIC_VOLUME`, el secuenciador (`scheduleMusic`, `startScheduler`, `stopScheduler`, `musicWanted`, `nextStep`, `nextTime`), el parámetro `pattern` de `createAudioEngine` y los métodos `startMusic`/`stopMusic` de la interfaz `AudioEngine`. Se mantienen el bus de efectos y su ganancia, que `setSettings` sigue poniendo a 0 al silenciar, y la comprobación en `playEffect`. El bus se conserva porque cortar la ganancia también apaga al momento las notas que ya estaban sonando.

### 4. Los tests de música se quitan y no se convierten en tests de silencio

Se borran el bloque `describe('música')` de `engine.test.ts`, el test "la portada pide música…" de `AudioProvider.test.tsx` y "durante la pregunta no hay música" de `PlayPage.audio.test.tsx`. Una vez quitada la API, que no haya música está garantizado por el compilador: `startMusic` no existe. Los tests de controles y ajustes se reescriben para el interruptor "Sonido", y se añade el caso de compatibilidad `{"effects":true,"music":false}` que aparece en la spec.

## Risks / Trade-offs

- [Un jugador que silenció solo la música esperaría silencio en la portada] → La portada ya no tiene música, así que sigue sin sonar nada salvo los efectos que provoque el jugador, que es lo que ya oía.
- [El cambio `letrero-neon-tubos-fundidos` se archiva antes o después que este y los dos tocan `game-audio`] → Modifican requisitos distintos ("Efectos de sonido del juego" en el otro; en este se quitan "Controles de audio" y "Música de fondo", se añade "Interruptor de sonido" y se modifica "Posición…"), así que el orden de archivo no importa.
- [El `Purpose` de la spec principal `game-audio` menciona la música, y un delta no puede cambiarlo] → Una tarea edita el `Purpose` al archivar el cambio.
