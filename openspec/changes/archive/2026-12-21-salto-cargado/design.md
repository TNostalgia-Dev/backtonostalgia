# Design

## Context

El salto lo dirige `runWarp` (`src/layout/scene.ts`) animando valores de `motion` que leen en cada fotograma el cielo (`Starfield`), la autopista (`NeonRoad`) y el coche (`DeLorean`). Lo que hay hoy:

- **Escenario:** `warp` sube hasta `warpPeak(años)`, que no llega a 1 en los saltos cortos, en `ACCEL_MS` (1600 ms) con una curva ease-in. Luego se mantiene durante un tramo proporcional a los años, destella solo si `flashStrength > 0` y frena en `BRAKE_MS` (1000 ms).
- **Coche:** usa `carLift`, `carEntry` y `carVanish`. Solo despega en un salto largo, y entonces serpentea al azar con `stepWander`. Tras el destello entra por abajo con `easeOut`, una curva distinta de la frenada de `warp` (`BRAKE_EASE`).
- **Velocidades:** la autopista avanza a `1 + warp·WARP_BOOST` (`roadPhase`), pero las partículas del coche caen a `0.12 + 0.22·(0.5 + warp)` px/ms. Cada una sigue su propia ley, así que coche y fondo no parecen ir a la misma velocidad.

Motivación y alcance: ver proposal.md.

## Goals / Non-Goals

**Goals:**
- Una sola línea de tiempo para todos los saltos, con cada fase en su propio valor animado, para poder probarla con el reloj falso.
- Que todo lo que transmite velocidad (autopista, partículas, líneas de las ruedas, entrada tras el destello) dependa de `warp` con la misma ley y la misma curva.

**Non-Goals:**
- Cambiar el cielo (`Starfield`, `sky.ts`), el destello o el fuego del suelo.
- Cambiar el contador de años del HUD: sigue usando `warpDuration`.

## Decisions

### 1. Línea de tiempo fija más un disparo proporcional

```
 0        ARRANQUE           CARGA      VIAJE (años)        DISPARO   DESTELLO  FRENADA
 |------1600 ms------|
 |--1400--|--DESPEGUE 1000 ms--|--500 ms--|--100..3400 ms------|--400 ms--|--90 ms--|--1000 ms--|
 warp  0 -> CHARGE_WARP (ease-in) se mantiene  -> 1 en SHOT_MS     1                   -> 0 (BRAKE_EASE)
 carLift         0 -> 1 (J, LIFT_EASE)
 carCharge                          0 -> 1
 carShot                                       0 -> SHOT_HOLD    -> 1 (ease-in)
 carSway                                       0 -> 1   ...  -> 0 (SWAY_OUT_MS antes del disparo)
 carEntry                                                                                0 -> 1 (BRAKE_EASE)
```

El viaje y el disparo juntos duran `min(3800, 500 + 75·años)`: el disparo son siempre los últimos `DASH_MS` (400 ms) más el destello.

- `warpDuration(años) = LIFT_START_MS + LIFT_MS + CHARGE_MS + min(3800, 500 + 75·años)`, con `LIFT_START_MS` = 1400, `LIFT_MS` = 1000 y `CHARGE_MS` = 500, es decir, de 3,4 a 6,7 s hasta el destello.
- El arranque dura `ACCEL_MS` = 1600 ms con `easeIn`: la autopista acelera desde el principio y el coche despega a 1,4 s, con el escenario al 80 % de la velocidad del arranque. Con 900 ms y una curva muy cerrada, el despegue empezaba a 600 ms, cuando la autopista apenas se movía, y parecía instantáneo. `warpTotal` le suma siempre `FLASH_IN_MS + BRAKE_MS`.
- `CHARGE_WARP` ≈ 0,5: por debajo de `TUNNEL_FROM` (0,6), así que mientras el coche carga se sigue viendo la autopista. El disparo la apaga.
- **Se quitan** `warpPeak`, `flashStrength`, `isLongJump`, `carVanish` y el impacto `settle`. Como todos los saltos llegan a `warp = 1`, el destello tiene siempre fuerza 1. Además, el disparo deja el coche casi como un punto en el destello, así que no hace falta encogerlo.
- **Alternativa descartada:** comprimir las fases fijas para mantener 2,1–5,4 s. El disparo de un salto de pocos años se quedaba en medio segundo, sin tiempo para verlo recorrer el túnel.

### 2. Una sola ley de velocidad: `groundSpeed(warp)`

- `scene.ts` exporta `groundSpeed(warp) = 1 + warp·WARP_BOOST`, que ya usa `roadPhase`. Las partículas del escape pasan a caer a `PARTICLE_VY·groundSpeed(warp)`, con una pequeña variación al azar. Las líneas de las ruedas siguen siendo proporcionales a `warp`.
- `WARP_BOOST` = 60: a la velocidad del arranque, el borde inferior de la autopista avanza unos 360 px/s, como una estrella de velocidad media que pasa a esa distancia del horizonte (`advance` y `project` de `sky.ts`). Con 14 iba de 4 a 7 veces más lenta que las estrellas. A 60 fps son 0,2 filas por fotograma a esa velocidad, lejos del medio fotograma en el que la cuadrícula parecería ir hacia atrás; más rápido, la autopista ya se está retirando.
- Así el coche, la autopista y las estrellas (que también dependen solo de `warp`) aceleran con la misma curva. No hay una velocidad del coche aparte: es la misma variable.
- **Alternativa descartada:** una motion value propia para la velocidad del coche. Duplicaría `warp` y podría desincronizarse.

### 3. Pose del coche por fases en vez de serpenteo

`carPose` recibe `lift`, `charge`, `shot`, `side`, `entry`, `warp` y `time`, y deja de usar `Wander`. Se borran `stepWander`, `newWander` y sus constantes.

- **Despegue** (`lift`, 0 → 1 en `LIFT_MS` con `LIFT_EASE` = [0,35, 0,1, 0,25, 1]): arranca sin tirón, hace la mitad del recorrido en un tercio del tiempo y frena despacio hasta posarse.
  - Sitio de carga: escala `CHARGE_SCALE` (≈ 1,6), más cerca de la cámara; `x = w/2 + side·CHARGE_SIDE·w`, con `CHARGE_SIDE` ≈ 0,15; altura `CHARGE_Y·h` (≈ 0,5). `side` vale −1 o 1, elegido al azar por `runWarp` en `carSide`.
  - Trayectoria en J: bézier cuadrática con el punto de control encima del sitio en la carretera, a `J_BEND` (≈ 0,25) del desnivel por debajo del sitio de carga. Sale casi en vertical y se va girando hacia su lado, siempre hacia arriba y hacia ese lado: nunca retrocede ni se pasa.
  - Profundidad: el tamaño base crece de 1 a `CHARGE_SCALE` con `smoothstep(LIFT_GROW_FROM, 1, lift)` (`LIFT_GROW_FROM` ≈ 0,2), dividido por `1 + LIFT_AWAY·sin²(π·lift / LIFT_AWAY_END)` en la primera mitad del recorrido (`LIFT_AWAY_END` ≈ 0,5, unos 330 ms con `LIFT_EASE`). Así, al empezar se aleja un poco (≈ 0,8) y desde ahí solo se acerca.
  - **Alternativa descartada:** una curva de tiempo que concentraba el recorrido al principio ([0,3, 0,6, 0,35, 1]). El alejamiento duraba solo 170–200 ms y se veía como un tirón. `sin²` hace que el alejamiento entre y salga sin tirones.
  - Inclinación: `side·(LIFT_BANK·sin(π·lift) − CHARGE_TILT·lift)`. Se ladea hacia su lado a mitad de la curva y llega inclinado hacia el centro.
  - **Alternativas descartadas:** el rebote con fotogramas clave por encima de 1 (el coche se pasaba de su sitio) y el semicírculo (empezaba yendo hacia el lado contrario y encogía y crecía 2,5 veces en 350 ms).
- **Carga** (`charge`): vibración en x e y de amplitud `CHARGE_SHAKE_PX·charge²·scale` a unos 30 Hz, que crece hasta el final de la carga. Los escapes (`drawVents`) se encienden con `charge`.
- **Viaje:** al pasar `warp` de `CHARGE_WARP` a `STILL_WARP`, la vibración se apaga. A la vez, `carShot` va de 0 a `SHOT_HOLD` en `HOLD_MS` (≈ 600 ms, ease-out): el coche se aleja hacia el punto de fuga hasta un punto lejano pero visible (profundidad ≈ 3,2, escala ≈ 0,5).
  - Así el disparo sale de ese punto.
  - **Mecerse** (`carSway`): va de 0 a 1 en `HOLD_MS` y vuelve a 0 en los `SWAY_OUT_MS` (300 ms) previos al disparo.
    - Eslalon de `SLALOM_AMP` (1) anchos de coche cada `SLALOM_MS` (2,5 s), ladeándose hacia donde va (`SLALOM_TILT` ≈ 10°).
    - Acelerones de ±`PULSE` (8 %) de tamaño cada `PULSE_MS` (1,4 s).
    - Flotar: en vertical, el eslalon sube y baja `FIGURE_AMP` (0,3) anchos dos veces por vuelta, un ocho tumbado, y encima flota `FLOAT_AMP` (0,18) anchos cada `FLOAT_MS` (3,7 s). Ese periodo no encaja con el del eslalon, así que el vuelo no se repite igual.
    - Todo sale del reloj, así que es determinista. El eslalon se mide en anchos del coche, de modo que en móvil es proporcional.
  - En los saltos de pocos años, el viaje dura menos que `HOLD_MS` y el disparo empieza antes de que el coche llegue al punto lejano. Como el disparo parte del valor que tenga, la transición es continua.
- **Disparo** (`shot`): en los últimos `DASH_MS` antes del destello y durante este, `carShot` va de `SHOT_HOLD` a 1 con ease-in.
  - El coche avanza en profundidad, `d = 1 + SHOT_DEPTH·shot` (`SHOT_DEPTH` ≈ 30). La escala es `CHARGE_SCALE / d`, y la distancia al punto de fuga `(w/2, HORIZON·h)` se divide también por `d`.
  - Acaba como un punto (escala ≈ 0,05) justo en el destello.
- **Estela de los escapes** (`stepRibbon`): sale mientras el escenario va a toda velocidad, y cada punto deriva alejándose del punto de fuga, como las estrellas, en vez de caer.
  - Como el coche se queda alrededor de su punto lejano, la estela marca la dirección del viaje; con el eslalon, ondula un poco.
  - En el disparo, el coche va hacia el punto de fuga y la estela queda detrás, en la misma recta.
- **Alternativa descartada:** un avance continuo por el túnel durante todo el viaje. En los saltos largos dejaba el coche como un punto quieto durante segundos.

### 4. Entrada tras el destello con la curva de la frenada

`carEntry` se anima de 0 a 1 en `BRAKE_MS` con `BRAKE_EASE`, la misma curva que `warp`. Así el coche entra deprisa y se posa justo cuando las estrellas vuelven a crucero. El fuego del suelo no cambia.

### 5. Líneas de las ruedas solo en el suelo

Ahora el coche despega a la mitad de velocidad. Para que no salgan líneas desde un coche que ya está encima del horizonte:
- las líneas se apagan del todo al llegar a `lift ≥ 0,25`;
- `groundLine` devuelve largo 0 si la rueda está por encima del horizonte.

## Risks / Trade-offs

- **[Un salto largo deja el coche varios segundos en el mismo sitio]** → Se mece en eslalon con acelerones, y la estela de luz y las estrellas a toda velocidad dan la sensación de avance. El disparo dura siempre lo mismo (400 ms más el destello), así que el final se ve igual en todos los saltos.
- **[Los saltos de pocos años ya no son discretos]** Destello y temblor en todos los saltos. → Lo ha pedido el usuario. La vibración del móvil sigue dependiendo de "Sonido".
- **[Coche grande delante del texto mientras carga]** → El sitio de carga va a un lado del centro, a media altura. Se comprueba en escritorio (1280 × 800) y en móvil (360 × 640).
