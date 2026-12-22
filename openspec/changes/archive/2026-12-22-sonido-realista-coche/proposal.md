# Proposal

## Why

El salto al pulsar "Viajar" dura de 4,4 a 7,7 s hasta el destello y 1 s más de frenada, pero su sonido es un barrido sintetizado de 1,2 s que suena al empezar: la mayor parte del viaje es muda, el tono baja mientras el coche acelera y el destello, el momento fuerte con temblor y vibración, no suena. El vuelo al pulsar el coche no tiene sonido. El motor de audio solo sabe tocar notas de oscilador, y con eso no hay motor, chorro ni estallido creíbles. Los efectos de la interfaz (acierto, revelado) son también notas sueltas que suenan planas, y la cuenta 3, 2, 1, ¡YA! antes de cada pregunta no suena.

## What Changes

- **Motor de audio más capaz:** además de notas, sabe tocar ruido, pasarlo por filtros que se mueven, modular el volumen con un trémolo y programar curvas largas de tono, filtro y volumen. Todo sigue generado en el navegador, sin archivos de audio ni librerías.
- **Sonido del viaje por fases:** el salto suena de principio a fin y sigue la animación: el motor sube de vueltas en el arranque, rugen los propulsores en el despegue, zumba y chisporrotea en la carga, silba el túnel mientras dura (más cuanto más se retrocede), un estallido coincide con el destello y todo baja y se apaga en la frenada. Sustituye al barrido `travel`.
- **Sonido del vuelo del coche:** al pulsar el coche, propulsores al subir, una ráfaga de viento en la vuelta, chorros que frenan al bajar y un golpe al aterrizar. Si empieza un salto en pleno vuelo, el sonido del vuelo se apaga enseguida, igual que el vuelo.
- **Con movimiento reducido** (sin animación del salto) solo suena el estallido.
- **Efectos de la interfaz con más cuerpo:** las notas pasan a sonar dobladas y un poco desafinadas, con un brillo de ruido y un eco corto donde ayuda.
- **Cuenta de lectura:** un pitido grave en el 3, el 2 y el 1 y uno agudo y largo en ¡YA!, como en una salida de carreras.
- **Racha de aciertos:** cada acierto de la misma pregunta suena un semitono más agudo que el anterior, hasta una octava.
- **Revelado con destellos:** cada estrella que se enciende suena con un destello suave, cada uno más agudo, y la mejor suena con la fanfarria de su rareza, mejorada.
- Rechazada, tictac, cierre y letrero de neón conservan su carácter, con el nuevo cuerpo.
- El interruptor "Sonido" silencia también los sonidos nuevos, incluso a mitad de sonido.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `game-audio`:
  - "Efectos de sonido del juego": la lista de sonidos sintetizados incluye el vuelo del coche;
  - se añaden "Sonido de la cuenta de lectura", "Racha de aciertos" y "Destellos del revelado";
  - se añaden "Sonido del viaje en el tiempo" (por fases, dura lo que el salto, estallido en el destello) y "Sonido del vuelo del coche".

## Impact

- `src/audio/engine.ts`: fuente de ruido, filtros, trémolo y `playCar(score)`, que toca un sonido del coche largo y apaga el anterior.
- `src/audio/carSounds.ts` (nuevo): la partitura del viaje y del vuelo, pura, con los tiempos de `scene.ts`.
- `src/audio/effects.ts`: se quita `travel`; los efectos pasan a ser capas (como el coche), con `count`, `go` y `star` nuevos.
- `src/game/QuestionStage.tsx`: cuenta de lectura y racha de aciertos.
- `src/game/StarReveal.tsx` y `src/pages/PlayPage.tsx`: un destello por estrella.
- `src/audio/audioContext.ts`, `AudioProvider.tsx`: exponen `playCar`.
- `src/pages/PlayPage.tsx`: el salto pide el sonido del viaje con sus puntos.
- `src/layout/DeLorean.tsx`: el vuelo pide su sonido.
- Tests: `engine`, `carSounds`, `PlayPage.audio`, `DeLorean`, y los dobles `fakeAudioContext` y `fakeAudioEngine`.
- Sin archivos nuevos en `public/`, sin dependencias y sin cambios en la base de datos.
