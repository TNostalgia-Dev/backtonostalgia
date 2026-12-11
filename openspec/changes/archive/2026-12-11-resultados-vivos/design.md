# Design

## Context

- **`src/layout/Layout.tsx`** decide por la ruta qué se ve. En `/jugar` (`isPlayRoute`), la cabecera flota sobre el contenido, no hay letrero y `main` ocupa todo el ancho sin pie. En las demás rutas el contenido va en una columna de 42rem, con el letrero encima y el pie debajo.
- **`src/pages/ResultsPage.tsx`:**
  - pinta cuatro `CrtFrame` (año, hecho, desglose y cuenta atrás);
  - aplica la época con `useEraTheme`, que pone `data-era` en `<html>` en un `useLayoutEffect` y lo quita al desmontar;
  - mientras carga enseña un skeleton.
- **La llegada:** `src/game/Arrival.tsx` enseña el año y "Has retrocedido N años" durante `ARRIVAL_PAUSE_MS` (1,6 s), se desvanece en 250 ms y navega a `/resultados` con `state.date`. El salto lo anima `runWarp` (`src/layout/scene.ts`), que termina con la frenada (`BRAKE_MS`).
- **Las épocas** (`src/index.css`, `[data-era=…]`) solo redefinen colores (`--color-bg`, `surface`, `ink`, `muted`, `line`, `accent`, `accent-ink`, `accent-2`). Las seis claras ponen `--decor: 0` y `color-scheme: light`. `--decor` apaga el resplandor del cielo, la autopista y el halo del letrero, y `useNeonFlicker` lo lee para no parpadear.
- **Colores fijos en el código:** la pista (`NeonRoad.tsx`, `VERTICAL` violeta y `HORIZONTAL` magenta) y el resplandor del cielo (`body::before`, degradados en `rgb()` fijos). Las estrellas usan tonos fijos (`TINTS` en `sky.ts`).
- **La portada** ya usa el patrón de primera pantalla completa (`min-h-[calc(100svh-…)]`) con "Cómo se juega ↓" y la información debajo.

## Goals / Non-Goals

**Goals:**
- La pantalla final, en el mismo escenario que la partida, sin corte desde la llegada.
- Un solo sitio donde cada época declara su paleta; la pista y el cielo la siguen sin código por época.
- Quitar el modo de época clara (`--decor`) entero, no dejarlo sin usar.

**Non-Goals:**
- Cambios en la RPC de resultados, en el hecho del año o en el texto para compartir.
- Animar la entrada de las secciones al hacer scroll: solo la primera pantalla tiene entrada, como en la portada.
- Teñir las estrellas por época: siguen con sus tonos blancos, rosas, lilas y azules. El tinte va en el fondo, el resplandor, la pista y el texto, como dice el spec.

## Decisions

### 1. `/resultados` es una ruta de escenario con pie
`Layout` pasa de un booleano (`playing`) a dos preguntas por ruta: si se ve el letrero y si hay pie.
- **`/jugar`:** ni letrero ni pie, como hasta ahora.
- **`/resultados`:** sin letrero, con la cabecera flotando ("Inicio" y audio) y `main` a todo el ancho. Al final va el pie, en la columna de siempre.

`ResultsPage` se encarga de su primera pantalla a todo el alto y de la columna de debajo.

*Alternativa:* dejar `/resultados` en la columna normal y esconder solo el letrero. No permite que la primera pantalla ocupe todo el alto sin restar la cabecera, y el año no quedaría en el mismo sitio que en la llegada.

### 2. El año llega al mismo sitio y después sube: llegada y pantalla final comparten maquetación
Un componente `ArrivalStage` pinta una columna a todo el alto (`--app-h`) con dos estados:
- **en el centro** (la llegada, y la pantalla final al aparecer): el año y "Has retrocedido N años" entre dos huecos iguales (`flex-1`); encima, el nombre de la época, pegado al año; debajo, lo de abajo pegado arriba.
- **asentada** (`settled`): el hueco de arriba se recoge (el nombre de la época y el año quedan bajo la cabecera), en medio va el hecho del año (`middle`, `flex-1`) y abajo el aviso del límite, "Compartir", la cuenta atrás y "Tu partida ↓", con el enlace en el borde inferior.

`Arrival` la usa en el centro y vacía. Como la cabecera flota en las dos rutas, el año aparece en la pantalla final exactamente en el mismo sitio. `Arrival` deja de desvanecerse: al acabar la pausa navega. En la pantalla final, el nombre de la época entra con un fundido; con los datos, tras 300 ms el año sube (`layout="position"` de Motion, 600 ms con `--ease-arrive`) y al terminar entran el hecho, lo de abajo y la lista con un fundido de 400 ms. Sin hecho para el año, el año se queda en el centro y lo de abajo entra en cuanto llegan los datos. Al abrir la pantalla directamente o recargar, sale ya asentada, sin fundidos. Con movimiento reducido, Motion no anima la subida: el año cambia de sitio de golpe.

El hecho tiene que caber en lo que sobra: cada nivel del recuadro lleva `min-h-0` y el hueco de la imagen tiene su proporción, así que, si falta alto, solo encoge la imagen; el título y el texto se leen enteros.

*Alternativa:* `layoutId` de Motion entre rutas. Necesita un `AnimatePresence` alrededor del `Outlet`, y la llegada no necesita moverse: la subida es solo de la pantalla final.

### 3. La pantalla final no espera a los datos para enseñar el año
`Arrival` pasa en `state` el año, los años retrocedidos y la fecha del reto. Si `state` trae el año, `ResultsPage` pinta la primera pantalla al momento:
- el año, los años retrocedidos y el nombre de la época (calculado del año);
- "Compartir", la cuenta atrás, el hecho y lo de debajo aparecen cuando llegan los datos (decisión 2).

Sin `state` (entrada directa o recarga) se mantiene el skeleton, ahora con la forma de la primera pantalla asentada (spec page-title, "Resultados mientras cargan"). Si los datos no coinciden con el año de `state`, mandan los datos.

### 4. La época se aplica en la frenada, con transición de propiedades registradas
- **Quién pone la época:** el tema lo controla un hook compartido, `useEraTheme(era)`, en `src/layout/era.ts` y movido desde ResultsPage.
- **En la partida:** `runWarp` acepta `onBrake`, que se llama al empezar la frenada. En el último salto, `PlayPage` pone ahí la época de destino.
  - Si la tercera pregunta cerró sin respuestas no hay salto, y la época se pone al montar `Arrival`.
  - Al navegar a `/resultados` no se quita: el `useLayoutEffect` de la pantalla final vuelve a poner la misma época en el mismo commit, así que no hay transición de ida y vuelta.
- **Cómo se anima:** los colores del tema y las variables nuevas del escenario se registran con `@property` (`syntax: '<color>'`), y así el navegador puede animarlos. La transición de 1 s solo está activa con `html[data-era-arriving]`, que `PlayPage` pone durante la llegada. Al salir de resultados, el tema base vuelve al momento. Con movimiento reducido no hay atributo ni transición.

*Alternativa:* una capa encima que haga el fundido. Taparía el cielo y la pista durante el cambio, justo lo que se quiere ver teñirse.

### 5. Variables de escenario derivadas de la paleta
Se añaden cuatro variables de color:
- `--road-1` y `--road-2`: las líneas verticales y horizontales de la pista;
- `--glow-top` y `--glow-horizon`: el resplandor de arriba y el brillo del horizonte.

En la base mantienen los valores actuales (violeta `rgb(176 38 255)`, magenta `rgb(255 47 185)` y los degradados de `body::before`). Para todas las épocas, una sola regla `[data-era]` las deriva de la paleta: la pista de `accent` y `accent-2`, y los resplandores de `color-mix()` de `accent` y `accent-2` con poca opacidad (el tinte suave). Así una época nueva solo declara su paleta.

`NeonRoad` lee `--road-1` y `--road-2` con `getComputedStyle(document.documentElement)` en cada fotograma, para seguir la transición. `body::before` usa las variables directamente.

*Alternativa:* leer las variables solo cuando cambia `data-era`, con un `MutationObserver`. No sigue la transición de 1 s, y la pista cambiaría de golpe.

### 6. Paletas nocturnas de las épocas claras
Mantienen su carácter y se pasan a noche. La tinta es el antiguo fondo claro, y los acentos se aclaran para leerse sobre oscuro:

| Época | bg | surface | ink | muted | line | accent | accent-ink | accent-2 |
|---|---|---|---|---|---|---|---|---|
| 2010s, noche plana | `#10141c` | `#1a2030` | `#f4f1ea` | `#a6a29a` | `#2f3747` | `#ff5a5f` | `#1a0507` | `#19c2b0` |
| 1960s, pop de noche | `#1a1030` | `#281a45` | `#fdf3e1` | `#b8a9c9` | `#47336b` | `#ff4f5e` | `#22050a` | `#ff9f1c` |
| 1950s, cafetería de noche | `#0d1f24` | `#163038` | `#e8f6f3` | `#93b3ad` | `#2c4d55` | `#ff6b86` | `#2a0810` | `#4fd1e8` |
| 1910s, sepia nocturno | `#1c150e` | `#2a2016` | `#ece3d0` | `#b3a58c` | `#4a3b2a` | `#d98b6c` | `#1c0d07` | `#a3b48a` |
| 1900s, placa antigua | `#1d160c` | `#2b2114` | `#f1e6cf` | `#b5a58a` | `#4d3d27` | `#e0a458` | `#1d1204` | `#9fb38a` |
| Siglo XIX, farolas de gas | `#17130d` | `#241e15` | `#e9dcc0` | `#ad9f84` | `#463a2a` | `#f2b84b` | `#1a1203` | `#c9c1ad` |

Son valores de partida: se revisan en el navegador y se comprueba que el texto (`ink` y `muted` sobre `bg` y `surface`) tenga contraste AA. Desaparecen `--decor`, `color-scheme: light` y los `--scanline` claros.

### 7. El hecho y la lista en piezas de cristal
- **El hecho del año (`YearFact`)**, en la primera pantalla, y la **lista de la partida**, debajo, usan `--glass` y `--glass-line`, como el HUD y el dock, en lugar de `CrtFrame`.
- **La lista:**
  - cabecera "Tu partida" con el total alineado como los puntos de cada pregunta;
  - por pregunta, una fila con el enunciado y "+N";
  - por respuesta, el punto de color de su rareza (`--color-tier-*`, el mismo de las estrellas), el texto, el nivel, "+N" y el % alineado a la derecha.
- **Debajo de la lista:** una línea corta sobre el % y "provisional" mientras el día siga abierto.
- **Los emojis** de rareza solo quedan en el texto para compartir.

## Risks / Trade-offs

- **`@property` y las transiciones de colores:** Firefox lo soporta desde la versión 128. → En un navegador sin soporte, el cambio de época es instantáneo y no se rompe nada.
- **`getComputedStyle` en cada fotograma de `NeonRoad`:** es una lectura por fotograma de dos variables. → Si se nota en móviles lentos, leer solo mientras `data-era-arriving` está puesto y cachear el resto del tiempo.
- **Contraste de las paletas nuevas:** son valores de partida. → Hay una tarea para medir el contraste y revisarlo en el navegador en las seis épocas.
- **Desajuste entre `state` y los datos:** el año de `state` podría no coincidir con los datos si el servidor corrige la puntuación. → Mandan los datos; el año cambiaría una sola vez al cargar, y en la práctica coinciden.
- **El letrero ya no muestra épocas:** se pierde el letrero teñido en resultados. Es lo decidido: la época se ve en el escenario.
