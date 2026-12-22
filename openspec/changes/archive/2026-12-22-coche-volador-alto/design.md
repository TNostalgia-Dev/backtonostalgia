# Design

## Context

El vuelo es de coche-volador (design.md archivado en `2026-12-22-coche-volador`):
- `carHop` va de 0 a 1 y `carPose` resta `hop · HOP_HEIGHT · carWidth(w)` a la `y`, con `HOP_HEIGHT` = 1 ancho de crucero (44-84 px).
- `runHop` sube en `HOP_UP_MS` (1100, `easeOut`), gira en los últimos `HOP_ROLL_MS` (800) de la subida y baja en `HOP_DOWN_MS` (800) con los fotogramas `[1, HOP_BRAKE_AT, 0]` en `times` `[0, 1 − HOP_BRAKE_AT, 1]` (`easeIn` y luego `easeOut`). Como el tramo de frenada tiene la misma proporción altura/tiempo que el de caída, la velocidad no da saltos al empezar a frenar.
- `hopJets` enciende los chorros de abajo al caer solo con `hop < HOP_BRAKE_AT`.
- `stepVapor` lanza el vapor desde cada chorro a `VAPOR_SPEED` (0,25 px/ms), que se frena en unos 200 ms: baja unos 50 px. `drawVapor` pinta círculos que crecen hasta `10k` de radio y `drawJets` llamas de `16k` de largo. En el suelo, todo eso queda por debajo de las ruedas.
- `scene.ts` no conoce el tamaño de la ventana; `DeLorean.tsx` sí (`w`, `h`) y es quien llama a `runHop` y a `hopJets`. `car.ts` importa de `scene.ts`, no al revés.

En la portada, el texto de arriba queda a un tercio del hueco libre entre la cabecera y el coche (`HomePage.tsx`), así que el hueco bajo el texto es unos 2/3 de ese espacio: unos 340 px en 1440 × 900, 270 en 1366 × 768, 320 en 390 × 844 y solo unos 95 en 844 × 390.

## Goals / Non-Goals

**Goals:**
- Un único valor de altura, proporcional al alto de la ventana, sin leer el DOM.
- Frenada siempre cerca del suelo, sea cual sea la altura del vuelo.
- Ni un píxel de vapor ni de llama por debajo de la línea de las ruedas.

**Non-Goals:**
- Medir el texto de la portada o ajustar la altura según la página.
- Perspectiva del humo sobre la autopista: el suelo es una línea horizontal.
- Cambiar el giro, los chorros del giro, el toque, el cursor o el corte del vuelo.

## Decisions

### 1. Altura en fracción del alto de la ventana

`HOP_HEIGHT` = 0,17 pasa a ser una fracción de `h`: `carPose` resta `hop · HOP_HEIGHT · h`.

Se empezó con 0,25, sacado de una estimación de la maquetación. Medido en el navegador, el logo de la cabecera empuja el lema hacia abajo y el hueco real es menor: con 0,25 el coche, al girar en lo más alto, pasaba por detrás del lema 14 px en 1440 × 900 y 51 px en 1366 × 768. El portátil de 1366 × 768 es el caso que manda: cabe hasta ~0,18. Con 0,17 (el giro suma la media diagonal menos la media altura del coche, ~22 px en escritorio):

| Ventana     | Sube    | Hueco del coche al lema | Margen girando |
|-------------|--------:|------------------------:|---------------:|
| 1440 × 900  | 153 px  | 233 px                  | ~58 px         |
| 1366 × 768  | 131 px  | 163 px                  | ~10 px         |
| 390 × 844   | 143 px  | 242 px                  | ~87 px         |

En escritorio se queda a unos dos tercios del camino al lema: es el precio del valor fijo, aceptado por el usuario. Sube de sobra para el giro, que necesita ~0,3 anchos (~25 px).

En el móvil tumbado (844 × 390) el lema ya tapa el coche aparcado, antes de este cambio: un toque ahí cae en el texto y el coche no vuela (`overContent`). Es un problema de maquetación de la portada, fuera de este cambio.

**Alternativas descartadas:**
- *Seguir en anchos de coche:* el hueco libre crece con la ventana y el coche no (máximo 84 px). Un número que llegue cerca del texto en escritorio lo atravesaría en móvil.
- *Medir el texto de la portada:* exacto, pero acopla la portada al coche y solo vale en una página. El usuario prefiere un valor fijo.

### 2. Tiempos y curvas: empujón y caída

`HOP_UP_MS` = 1500, `HOP_ROLL_MS` = 800 (el giro, en los últimos 800 ms de la subida, igual que ahora) y `HOP_DOWN_MS` = 1100. Vuelo de 2,6 s más el traqueteo. Con 2-3 veces más altura, mantener los tiempos de antes multiplicaría la velocidad por 2 o 3. Son ajustes a ojo.

Curvas cúbicas, como un cohete que da un empujón y luego vuela por inercia (ajuste pedido por el usuario tras verlo): la subida va con `1 − (1 − t)³`, rápida al principio y frenando hasta pararse arriba, y la caída con `t³`, despacio arriba y cada vez más deprisa, hasta la frenada, que vuelve a ser `1 − (1 − t)³`. Las cúbicas marcan más el cambio de velocidad que `easeOut` y `easeIn` de motion, que se veían casi a velocidad constante. Los chorros de abajo solo empujan al principio: se apagan al llegar al 35 % de la altura (`TAKEOFF_HOP`), unos 300 ms, en lugar de seguir encendidos al 60 % hasta arriba. Igual los del giro: a tope al empezar la vuelta y apagados al llegar a un cuarto (`ROLL_PUSH`, unos 250 ms); el resto de la vuelta lo da la inercia, y en el último cuarto se encienden los contrarios (el par que giraría al otro lado), cada vez más fuertes hasta acabar la vuelta, para frenarla: el empujón y la frenada son simétricos. Ya no dependen de la velocidad de giro, así que `hopJets` deja de recibirla.

### 3. Frenada a altura fija sobre el suelo

La frenada empieza a `HOP_BRAKE_CARS` = 0,8 anchos de crucero sobre el suelo, no en una fracción de la altura. En unidades de `carHop`:

```
brakeAt = min(0,5, HOP_BRAKE_CARS · carWidth(w) / (HOP_HEIGHT · h))
```

Lo calcula una función pura de `car.ts` (`hopBrakeAt(w, h)`). `DeLorean.tsx` se lo pasa a `runHop` al pulsar y a `hopJets` en cada fotograma. `runHop` usa `[1, brakeAt, 0]` en `times` `[0, 1 − brakeAt, 1]`: la proporción altura/tiempo sigue siendo la misma en los dos tramos, así que la velocidad sigue sin dar saltos. Sustituye a la constante `HOP_BRAKE_AT`.

- 1440 × 900: brakeAt ≈ 0,44 → frena los últimos ~480 ms, desde ~67 px.
- 1366 × 768: ≈ 0,51, se queda en 0,5 → ~550 ms.
- 390 × 844: ≈ 0,25 → ~270 ms.
- El tope de 0,5 evita que, en una ventana muy baja, la frenada ocupe casi toda la bajada.

0,8 anchos en vez de los 0,25 de antes: con caídas más largas el coche llega más rápido al suelo y necesita más recorrido de frenada para que se vea. Se empezó con 0,5 y el usuario pidió que los chorros se encendieran antes en la bajada.

Si la ventana cambia de tamaño en pleno vuelo, `runHop` sigue con el `brakeAt` del principio y `hopJets` usa el nuevo: los chorros se encenderían unos ms antes o después. Se acepta.

**Alternativa descartada:** pasar a `scene.ts` el tamaño de la ventana. Le daría una dependencia de la geometría del coche que hoy solo tiene `car.ts`.

### 4. Suelo: línea de las ruedas en reposo

`groundY = cruiseBox(w, h).bottom`. Las ruedas (`WHEELS`, y = 67,5 de 68) apoyan a medio punto del borde inferior de la caja: la diferencia no se ve. Solo hay chorros en el vuelo, que solo empieza en crucero, así que el suelo de crucero es siempre el que toca.

### 5. Vapor que choca y se abre

`stepVapor(particles, dt, jets, groundY, random)`: tras moverlas, cada partícula por debajo de `groundY` vuelve a `groundY`, su velocidad vertical hacia abajo pasa a horizontal (`vx += lado · vy · GROUND_SPREAD`, `vy = 0`) y sigue frenándose como el resto. `lado` es el signo de su `vx` (el abanico del chorro ya les da uno) o uno al azar si es 0. `GROUND_SPREAD` ≈ 0,8, a ojo. Así el chorro se abre a los dos lados de cada rueda, como un chorro real contra el suelo. El vapor que va hacia arriba (el del escape en el giro) no cambia.

### 6. Recorte al pintar

En `DeLorean.tsx`, `drawVapor` y `drawJets` se pintan con un recorte al rectángulo `(0, 0, w, groundY)` (`ctx.save`, `rect`, `clip`, `restore`). Los círculos crecen y las llamas miden `16k`: sin recorte, su borde asomaría por debajo aunque el centro esté en el suelo. Solo el recorte cortaría el humo en una raya recta; con la decisión 5, el recorte solo quita el borde de las partículas que ya van a ras del suelo.

**Alternativa descartada:** quitar las partículas al llegar al suelo. El humo desaparecería de golpe justo donde debería acumularse.

## Risks / Trade-offs

- [Con otra cabecera o un lema más alto, 0,17 podría quedarse corto de margen en 1366 × 768] → El margen allí es de ~10 px; si cambia la portada, volver a medir.
- [En /jugar, con más de 100 px de vuelo, el coche puede pasar por detrás del texto de la pregunta] → El canvas está detrás del contenido, así que no tapa nada. Se mira en la captura de /jugar y se acepta mientras la pregunta siga legible.
- [Los nuevos tiempos o la altura de frenada pueden no gustar a ojo] → Son constantes con nombre; se ajustan en la comprobación del navegador sin cambiar el diseño.
- [En escritorio el coche se queda a unos dos tercios del camino hacia el texto] → Es el precio del valor fijo, aceptado por el usuario.
