# Design

## Context

- La partida vive en `src/pages/PlayPage.tsx` y la conduce `src/game/machine.ts` (fases `loading → ready → starting → question → reveal → … → travel`) a través de `useGameMachine`. El reducer no sabe la hora: la lectura y el tiempo restante los calcula la vista con el reloj del servidor (`clock.ts`).
- El fondo (`Starfield`, 46 `<span>` animados con CSS; `NeonRoad`, cuadrícula en `<canvas>` con `requestAnimationFrame`) lo pinta `src/layout/Layout.tsx`, fuera de `PlayPage`. Ahora mismo nada comunica la fase de la partida al fondo. `src/game/gameContext.ts` solo da acceso a la API.
- `QuestionReveal`, `Countdown` y `TravelAnimation` solo los usa `PlayPage`, así que se pueden sustituir sin tocar otras pantallas.
- La RPC de cierre devuelve `reveal.points` por pregunta, y `get_today` trae el `reveal` de todas las preguntas cerradas. El año del HUD se puede calcular en el cliente sin cambiar el servidor.
- Para la referencia visual (krillion.io) y la motivación, ver proposal.md. Los requisitos están en `specs/game-stage` y en los deltas.

## Goals / Non-Goals

**Goals:**
- Un único escenario continuo (cielo, autopista y HUD) en el que la fase de la partida cambia el movimiento del fondo sin recrear componentes.
- Las animaciones de la interfaz (entradas, revelado, salto, números) con una sola librería y respetando `prefers-reduced-motion` desde un único punto.
- Lógica de tiempos (secuencia del revelado, años del HUD) en funciones puras con test.

**Non-Goals:**
- Cambios en `/resultados`, `/estadisticas`, `/cuenta` o la base de datos.
- Un contexto de React nuevo para el estado de la partida: la máquina sigue en `PlayPage`.
- WebGL o librerías 3D.

## Decisions

### 1. `motion` para la interfaz, canvas para el fondo
Se añade `motion` (`motion/react`). Se usa en:
- `AnimatePresence` entre fases (lectura, respuesta, revelado y salto);
- la entrada del HUD y el dock;
- el vuelo de la palabra aceptada y el temblor de la rechazada;
- el encendido escalonado de las estrellas;
- el año que rueda (`animate` sobre un `MotionValue`);
- la entrada única del hero de la portada al cargar. Las secciones bajo el hero no aparecen con el scroll: tanto Impeccable como design-taste-frontend lo desaconsejan, porque una entrada idéntica en cada sección es decoración.

`<MotionConfig reducedMotion="user">` en `Layout` desactiva las transformaciones de una vez con movimiento reducido.

*Alternativas:* CSS keyframes, como ahora, no permiten encadenar con precisión el revelado, el salto y la llamada a `start` ni interrumpirlos (completar el revelado al momento). GSAP pesa más y no es declarativo en React.

### 2. Una velocidad compartida en vez de un contexto de juego nuevo
El fondo solo necesita saber "cuánto acelerar". Se exporta un único `MotionValue<number>` de escenario (`src/layout/scene.ts`, `warp`: 0 en crucero, 1 en salto). `Starfield` y `NeonRoad` lo leen en cada fotograma con `warp.get()`, sin rerenderizar React, y `PlayPage` lo anima con `animate(warp, …)`.

Al ser global de módulo, igual que el `STARS` actual, no hace falta Provider. Los tests lo devuelven a 0 en `afterEach`.

*Alternativa:* un `SceneContext` con la fase completa. Sería más código y más rerenders, y ninguna otra pieza del fondo necesita la fase. Si algún día el fondo tiene que reaccionar a más estados, ese valor se convierte en un contexto.

### 3. `Starfield` pasa a canvas
Las estelas necesitan que cada estrella se alargue en la dirección de su radio desde el punto de fuga. Con 46 `<span>` eso exige rotar y escalar cada uno en cada fotograma.

En canvas, cada estrella tiene `(ángulo, radio, tinte, fase de titileo)`:
- en crucero titila (alfa con un seno);
- con `warp > 0` avanza hacia fuera y se pinta como una línea cuya longitud es proporcional a `warp`.

Las estrellas fugaces se pintan en el mismo bucle. Con movimiento reducido se dibuja un único fotograma, como ya hace `NeonRoad`. `NeonRoad` multiplica su velocidad de avance por `1 + warp * k`.

### 4. Las estrellas del revelado son DOM sobre el canvas
Las estrellas de las respuestas llevan su texto (el nivel lo dicen el color y el tamaño), y tienen que ser legibles, seleccionables por el lector de pantalla y animables. Por eso son elementos posicionados de forma absoluta en la franja del cielo (sobre el horizonte), no píxeles del canvas.

En el salto, Motion las estira en la dirección de su radio y las desvanece a la vez que el canvas pasa a estelas, así que visualmente se funden.

- **Colocación determinista** (`starLayout(n, seed, maxCols)`): una rejilla con celdas de sobra, elegidas con un azar sembrado por la pregunta y con un desplazamiento dentro de cada celda. Así al recargar las estrellas quedan en el mismo sitio. La capa del cielo acaba encima del titular, que va abajo, sobre la autopista, donde estaba el dock: las estrellas nunca lo tapan. En el móvil se usan 3 columnas.
- **Color y tamaño por nivel**: se definen tokens `--color-tier-*` y `--star-*` en `index.css`, dentro de la paleta del rótulo (`siempre` lavanda tenue, `ayer` lila claro, `retro` azul eléctrico, `vintage` magenta, `reliquia` dorado). Sustituyen a los emojis de `TIER_INFO` en esta pantalla.
- **Accesibilidad**: una lista `sr-only` con cada respuesta, su nivel y sus puntos, más el titular en un encabezado. La capa animada lleva `aria-hidden`.

### 5. Secuencia del revelado como función pura
`revealSchedule(answers)` devuelve el orden y el retardo de cada estrella:
- orden por puntos ascendentes, y con los mismos puntos, en el orden en que se dieron;
- las anteriores a la mejor salen en cascada con un paso de `min(250 ms, 3000 ms / n)`;
- pausa de 700 ms antes de la mejor;
- el titular, 600 ms después.

El total queda acotado por debajo de 6 s sea cual sea `n` (con test para 1, 15 y 50 respuestas).

Al encenderse la mejor estrella suena `reveal-<nivel>`, como ahora. `close` suena al llegar el tiempo a 0. Pulsar la pantalla, Enter o Espacio salta al estado final.

### 6. El historial de preguntas cerradas lo lleva `useGameMachine`; el salto lo hace la vista
`useGameMachine` guarda `closed: { position; points; bestTier | null }[]` fuera de las vistas del reducer, porque la fase `starting` lo perdería entre preguntas. Se construye con `closedFromToday(today)` al cargar y se amplía con `closedQuestion` en cada cierre. `hudProgress(challengeYear, closed, revealing)`, una función pura de `machine.ts`, da el año y los puntos del HUD:
- sin pregunta en revelado, resta todas las preguntas cerradas;
- en `reveal`, resta todas menos la que se está revelando, porque su salto aún no se ha hecho.

`MIN_YEAR` se aplica con `travelInTime`. `finish` marca el cierre en su referencia antes del render, para que dos llamadas seguidas no cierren dos veces.

El salto no es una fase del reducer: es una animación de la vista. Al pulsar "Viajar":
- **Pregunta 1 o 2:** `PlayPage` pasa a "saltando", anima `warp` y el año hasta el valor nuevo (≤ 2,5 s) y **al terminar** llama a `actions.start(next)`. Así el reloj de lectura del servidor no empieza durante el salto.
- **Pregunta 3:** se despacha `travel`, como ahora, y el componente de llegada hace el mismo salto hasta el año de destino. Después muestra "Has retrocedido N años" (1,6 s, `ARRIVAL_PAUSE_MS`, para que dé tiempo a leerlo) y navega a `/resultados` con la fecha del reto, como hoy.

Mientras `starting` sigue a un salto, se mantiene el escenario (HUD y cielo en crucero) en lugar del skeleton. El skeleton queda solo para la carga inicial (spec `loading-states`).

*Alternativa:* una fase `jumping` en el reducer. Duplica estado que solo importa a la animación y complica la reanudación: al recargar durante un salto lo correcto es volver al revelado, y eso ya sale de `get_today`.

### 7. Sin "Terminar" ni lista
Se quitan el botón y la lista de `AnswerInput`. Se mantienen:
- `accepted`, para detectar repetidas;
- el `role="status"` con "¡Dentro!" (sin la etiqueta de la respuesta), "Ya la tienes" y "No está en la lista";
- la sugerencia y el foco, sin cambios.

`finish` sigue en `useGameMachine` para el fin del tiempo y para la respuesta `closed` del servidor. El contador de respuestas aceptadas es `question.accepted.length`, que se muestra en el dock.

### 8. Dock y teclado del móvil
La pantalla de juego es una columna de alto `var(--app-h)`:
- arriba, el HUD;
- en medio, la tarjeta del enunciado, que puede encoger;
- abajo, el dock.

`--app-h` lo fija un pequeño hook con `visualViewport.height` (y `100dvh` por defecto), porque Safari en iOS no encoge el viewport de layout al abrir el teclado. Se añade `interactive-widget=resizes-content` al `<meta name="viewport">` para Chrome en Android.

El anillo de tiempo es un SVG con `stroke-dashoffset`. La barra es un `scaleX` sobre el tiempo restante, calculado con `useServerNow`, que ya existe.

### 9. Cabecera según la ruta
`Layout` ya decide el botón "Inicio" por la ruta (`showsHomeLink`). Con el mismo patrón, `isPlayRoute` oculta el letrero y el pie en `/jugar`, con una salida de Motion al entrar. Los controles de audio no cambian.

### 10. Portada
La primera pantalla (cabecera + hero) ocupa `100svh`. El hero usa `min-h-[calc(100svh-var(--header-h))]`, y `--header-h` lo fija `Layout` con un `ResizeObserver` sobre la cabecera. El hero contiene:
- el lema "3 preguntas · 1 minuto · cuanto más rara, más atrás viajas";
- la acción principal;
- la cuenta atrás si el reto está completado;
- una pista para hacer scroll (flecha con `motion`).

Debajo van las secciones "Cómo se juega", la escala de rarezas (con los colores de estrella del punto 4) y "El viaje en el tiempo". Salen de la tarjeta CRT y de la lista actual; la lógica de `DayAction`, `LoadError` y `NextChallenge` se reutiliza tal cual.

## Risks / Trade-offs

- **[Rendimiento en móviles modestos]** Dos canvas a 60 fps más Motion → los canvas ya se ajustan a `devicePixelRatio`. El número de estrellas se limita por superficie (≤ 120) y los bucles se paran con `document.hidden`. Se mide con el panel de rendimiento durante el salto.
- **[Legibilidad de las etiquetas con muchas respuestas]** Con 15 o más estrellas, el texto se solapa en 360 px → en pantallas estrechas las estrellas de "Lo de siempre" muestran solo el punto, sin etiqueta (la lista `sr-only` y el resumen de `/resultados` las conservan). `starLayout` reserva celdas sin solaparse.
- **[El salto retrasa la siguiente pregunta]** Llamar a `start` al final del salto añade hasta 2,5 s más la latencia de red → se mantiene el cielo en crucero durante `starting` para que la espera no se lea como un corte.
- **[El valor global `warp` en tests]** Puede filtrarse entre tests → se reinicia en el setup de Vitest.
- **[iOS y el teclado]** `visualViewport` cambia con retraso al abrir el teclado → la tarjeta del enunciado puede encoger, y su texto se ajusta con `text-wrap: balance` y un tamaño mínimo. Se verifica con Playwright con un viewport de 360 × 640 y el campo enfocado.
- **[Rompe e2e y tests unitarios]** "Terminar", "Siguiente" y la lista "Respuestas aceptadas" desaparecen → `e2e/day.spec.ts` instala el reloj falso de Playwright (`page.clock`) y lo adelanta 60 s para que el cliente detecte el fin del tiempo y llame a la RPC de cierre. El servidor ya acepta el cierre antes de hora, que era lo que usaba "Terminar". El test comprueba el contador de respuestas en lugar de la lista y busca "Viajar" en lugar de "Siguiente".
- **[La RPC de cierre se puede llamar antes de tiempo sin botón]** → no da ventaja: cerrar antes solo quita tiempo a quien lo hace. Se mantiene para no tocar el servidor.

## Migration Plan

Despliegue normal del front. No hay migraciones de base de datos y la RPC de cierre sigue existiendo. Para volver atrás basta con revertir el commit. Las partidas a medias se reanudan igual, porque el estado sale de `get_today`.

## Open Questions

- Ajuste fino de los tiempos (paso de la cascada, pausa antes de la mejor, duración del salto), dentro de los límites de la spec, al revisar el movimiento con capturas seguidas.
