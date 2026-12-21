# Proposal

## Why

El salto entre preguntas tiene dos versiones: en uno corto el coche solo acelera por la carretera y en uno largo despega y serpentea al azar. Ninguna convence. El coche no parece ir a la velocidad que marcan las estrellas y el vuelo al azar no cuenta nada. Queremos un único salto con una historia clara: el coche arranca a la velocidad que muestran las estrellas, despega, se acerca a la cámara a un lado mientras carga el salto vibrando y, cuando está cargado, se dispara por el túnel hasta desaparecer.

## What Changes

- **BREAKING:** todos los saltos con puntos son iguales. Ya no hay salto corto sin despegue ni destello: todos llegan al túnel, acaban en destello y en todos el coche vuela. Los años solo cambian cuánto dura el viaje a toda velocidad.
- **Arranque:** el coche acelera por la autopista con su estela de neón y una línea por rueda. Su velocidad es la misma que muestran las estrellas y la autopista: suben juntas desde crucero.
- **Despegue y carga:** en el último tramo del arranque, el coche despega por una curva en J: se aleja un poco al principio y luego se acerca, girando y ladeándose, hasta posarse en su sitio de carga, más cerca de la cámara y un poco a un lado, al azar. Allí carga el salto: vibra cada vez más y sus escapes se encienden. Mientras carga, las estrellas y la autopista mantienen la velocidad del arranque.
- **Viaje:** cuando está cargado, las estrellas pasan a toda velocidad y el coche se aleja hasta un punto lejano pero visible y se mece allí (eslalon y acelerones) durante el tiempo que marquen los años. La estela de sus escapes sale hacia la cámara, como las estrellas.
- **Disparo:** justo antes del destello, el coche sale disparado al punto de fuga y desaparece con el destello.
- **Vuelta:** tras el destello, el coche vuelve a entrar por abajo con el surco de fuego, como ahora. Ahora frena a la vez que las estrellas y se para en su sitio justo cuando el escenario vuelve a crucero.
- Se quita el vuelo al azar (serpenteo) y el temblor suave al acabar un salto corto. El temblor fuerte y la vibración del destello pasan a darse en todos los saltos.
- La duración sigue siendo proporcional a los años, pero el salto se alarga un poco por las fases fijas: pasa de 2,1–5,4 s a 3,4–6,7 s hasta el destello, porque el coche corre más de un segundo por la carretera antes de despegar.
- Las estrellas, la autopista, el destello y el movimiento reducido no cambian.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `game-stage`: "Salto entre preguntas" pasa a ser igual para todos los saltos (siempre túnel y destello) y con duración de 3,4 a 6,7 s.
- `scene-car`:
  - se quitan "Acelerón en un salto corto" y "Vuelo en un salto largo";
  - se añaden "Arranque por la carretera", "Autopista a la velocidad de las estrellas", "Despegue en J", "Carga del salto", "Viaje a toda velocidad", "Disparo al horizonte", "Desaparición en el destello" y "Vuelta por la carretera";
  - cambian "Desaparición en el destello y vuelta por la carretera", "Temblor solo del fondo" y "Vibración con el temblor", que dejan de distinguir saltos cortos y largos.

## Impact

- `src/layout/scene.ts`: `runWarp` con las nuevas fases (arranque, despegue, carga, disparo, destello y frenada), nuevos valores del coche (`carCharge`, `carShot`, `carSide`), nueva `warpDuration`. Se quitan `warpPeak`, `flashStrength`, `isLongJump` y el impacto `settle`.
- `src/layout/car.ts`: pose de carga y de disparo, y vibración de carga. Se quita el vuelo al azar (`stepWander` y sus constantes).
- `src/layout/DeLorean.tsx`: lee los valores nuevos; escapes encendidos según la carga.
- `src/pages/PlayPage.tsx`: vibración solo en el destello.
- Tests de `scene`, `car`, `DeLorean` y `PlayPage`.
- Sin cambios en la API, la base de datos ni las dependencias.
