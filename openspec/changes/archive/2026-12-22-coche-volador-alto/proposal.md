# Proposal

## Why

Desde que la portada pone el botón debajo del coche, entre el coche y el texto de arriba (el lema, la cuenta atrás del próximo reto o el aviso del día) queda mucho cielo vacío, y el vuelo al pulsar el coche, de un ancho de coche (44-84 px), se queda en un saltito. Además, al despegar y al aterrizar el vapor de los propulsores sale hacia abajo desde las ruedas y se pinta por debajo del asfalto, como si el suelo no existiera.

## What Changes

- **Vuelo más alto:** el coche sube 0,17 del alto de la ventana en lugar de un ancho de coche, en todas las pantallas. Es un valor fijo, sin medir el texto: en la portada se queda por debajo del texto de arriba (en escritorio, a unos dos tercios del camino). Se empezó con un cuarto (0,25), pero medido en el navegador tapaba el lema en escritorio.
- **Tiempos más largos:** la subida y la bajada duran algo más, para que subir dos o tres veces más no parezca un disparo. El vuelo pasa de unos 2 s a unos 2,6 s.
- **Empujón y caída:** el coche sube como tras un empujón, rápido al principio y cada vez más despacio, y cae al revés, cada vez más deprisa. Los chorros de despegue solo se ven al principio de la subida, los del giro solo al principio de la vuelta (y los contrarios al final, para frenarla), y los de la bajada se encienden antes, a casi un ancho de coche del suelo.
- **Frenada cerca del suelo:** la frenada final empieza a una altura fija sobre el suelo, medida en anchos de coche, y no en una fracción de la altura del vuelo, que con la nueva altura la haría empezar a media subida.
- **Vapor pegado al suelo:** el suelo es la línea de las ruedas del coche en reposo. El vapor que llega a esa línea deja de bajar y se abre hacia los lados, a ras del asfalto. El vapor y las llamas azules se recortan en esa línea: nunca se ve nada por debajo.
- Sin cambios en el giro, los chorros del giro, el cursor, los casos en que no se vuela ni el corte al pulsar "Viajar".

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `scene-car`:
  - "Vuelo con propulsores al pulsar el coche": la altura pasa a 0,17 del alto de la ventana y la duración a unos 2,6 s;
  - "Propulsores de hidrógeno": los chorros de despegue solo al principio de la subida, los del giro solo al principio de la vuelta (y los contrarios al final, para frenarla), y los de la bajada antes;
  - se añaden "Vuelo por debajo del texto de la portada" y "Vapor a ras del suelo" (el vapor se abre a los lados al llegar al suelo y nada se ve por debajo).

## Impact

- `src/layout/scene.ts`: `HOP_HEIGHT` pasa a fracción del alto de la ventana; nuevos tiempos; la frenada deja de ser una constante (`HOP_BRAKE_AT`) y `runHop` recibe dónde empieza.
- `src/layout/car.ts`: `carPose` usa la nueva altura; nueva función pura para el punto de frenada; `hopJets` recibe ese punto; `stepVapor` recibe la línea del suelo.
- `src/layout/DeLorean.tsx`: calcula el punto de frenada y la línea del suelo, se los pasa a `runHop`, `hopJets` y `stepVapor`, y recorta el vapor y las llamas en el suelo.
- Tests de `scene`, `car` y `DeLorean`.
- Sin cambios en la API, la base de datos ni las dependencias.
