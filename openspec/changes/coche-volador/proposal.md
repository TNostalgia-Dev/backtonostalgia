# Proposal

## Why

El coche del escenario solo cobra vida en el salto. Queremos un easter egg: al pulsar sobre él, despega con propulsores de hidrógeno, como los coches voladores de los anuncios, da una vuelta completa sobre sí mismo y vuelve a la carretera. Es un guiño para quien lo descubre, sin cambiar nada del juego.

## What Changes

- **Vuelo al pulsar el coche:** en cualquier pantalla, al pulsar donde se ve el coche, este sube en vertical, en línea recta, una altura de un ancho de coche aproximadamente, sostenido por chorros de hidrógeno hacia abajo: una llama azul pálida, casi invisible, y vapor blanco. Mientras acaba de subir da un giro de 360° en el plano de la pantalla (un alabeo), en un sentido al azar, empujado solo por un chorro arriba y otro abajo del coche. En cuanto llega arriba baja, frenando con los chorros, sin quedarse quieto en el aire, y aterriza con un traqueteo corto. Dura unos 2 s.
- **Cuándo no ocurre:**
  - durante el salto entre preguntas (desde que se pulsa "Viajar" hasta que el coche vuelve a su sitio);
  - mientras ya está volando: los toques se ignoran;
  - con `prefers-reduced-motion: reduce`;
  - si el toque cae sobre un botón, un enlace o un campo, que siguen recibiendo su clic como hasta ahora, o sobre las letras de un texto.
- **Cursor de mano:** con ratón, al pasar por encima del coche cuando un toque lo haría volar, el puntero es una mano.
- **Viajar en pleno vuelo:** si el jugador pulsa "Viajar" con el coche en el aire, el vuelo se corta: el coche vuelve a la carretera en unos 200 ms y el salto arranca sin esperar. El salto no se retrasa nunca por el easter egg.
- **BREAKING (spec):** el coche deja de ser totalmente inerte. "Coche en la autopista" decía que el coche no recibe clics ni toques. Ahora un toque sobre el coche que no cae sobre nada interactivo lo hace volar. El canvas sigue sin capturar eventos y sigue oculto para las tecnologías de asistencia.
- Sin sonido y sin cambios en el salto, el cielo ni la autopista.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `scene-car`:
  - cambia "Coche en la autopista": un toque sobre el coche, fuera de cualquier elemento interactivo, lo hace volar;
  - se añaden "Vuelo con propulsores al pulsar el coche", "Cursor de mano sobre el coche", "Propulsores de hidrógeno", "Un solo vuelo a la vez", "Sin vuelo durante el salto", "El salto corta el vuelo" y "Sin vuelo con movimiento reducido".

## Impact

- `src/layout/scene.ts`:
  - nuevos valores animados del vuelo y una función que lo anima;
  - `runWarp` corta el vuelo al empezar y bloquea uno nuevo mientras dura.
- `src/layout/car.ts`: `carPose` suma la altura y el giro del vuelo y el traqueteo del aterrizaje; nuevas funciones puras para la caja del coche y los chorros.
- `src/layout/DeLorean.tsx`:
  - escucha los toques en el documento y comprueba si caen sobre el coche;
  - dibuja los chorros de hidrógeno (hacia abajo, y arriba y abajo del coche mientras gira).
- `src/test/setup.ts`: deja los valores nuevos en reposo entre tests.
- Tests de `scene`, `car` y `DeLorean`.
- Sin cambios en la API, la base de datos ni las dependencias.
