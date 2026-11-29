# Design

## Context

- `src/components/NeonSign.tsx` dibuja el letrero con cuatro piezas: "Back", la flecha (SVG), "to" y "Nostalgia". Cada palabra es un único `<span class="neon-word">` con `-webkit-text-stroke` y un `filter: drop-shadow(...)` multiplicado por `--decor` (`src/index.css`, bloque "Letrero de neón").
- `src/layout/Layout.tsx` envuelve el letrero en `<Link to="/" aria-label="Back to Nostalgia: inicio" class="neon-link">`. `.neon-link:hover/:focus-visible` intensifica el halo con una transición. La fila superior de la cabecera solo tiene `AudioControls`, alineado a la derecha con `justify-end`.
- `Layout` no se desmonta al navegar entre rutas, así que el estado de `NeonSign` sobrevive a los cambios de pantalla. Las rutas son `<Routes>` declarativas, sin data router, así que `Layout` no conoce la fase de `/jugar`.
- Las épocas claras ponen `--decor: 0` en `<html>`; la lista de épocas solo vive en `index.css`. Ya existe `prefersReducedMotion()` en `src/game/travel.ts`.
- Los efectos son listas de notas de oscilador en `src/audio/effects.ts` (`EffectName`, `EFFECTS`) y se reproducen con `useAudio().playEffect`. Sin `AudioProvider` (tests) no suena nada. El audio se desbloquea con la primera interacción.
- jsdom no implementa `Element.animate` ni `matchMedia`, y no dispara `animationend`.

Los requisitos están en `specs/brand-header`, `specs/game-audio` y `specs/home-navigation`.

## Goals / Non-Goals

**Goals:**

- Que la lógica que decide cuándo, qué pieza y si se funde sea pura y se pruebe con azar y reloj controlados, sin depender de animaciones.
- Animar solo `opacity` en piezas pequeñas y no tocar el `filter` de las palabras.
- Cero dependencias nuevas.

**Non-Goals:**

- Guardar la letra fundida entre recargas.
- Encendido animado del letrero al cargar la página.
- Que el teclado pueda arreglar la letra fundida: es un adorno oculto a las tecnologías de asistencia y no afecta al juego.
- Mostrar el botón "Inicio" en el error de `/jugar` a través de la cabecera (ver decisión 7).

## Decisions

### 1. Piezas: una letra, un `<span>`

"Back" y "Nostalgia" se parten en un `<span class="neon-letter">` por letra, dentro del mismo `<span class="neon-word">`, que conserva el trazo y el `drop-shadow`. "TO" y la flecha son una pieza cada uno. Hay 15 piezas con un índice estable: 4 de BACK, flecha, TO y 9 de NOSTALGIA. Cada una tiene un flag `fusible`, que es `true` solo en las letras.

- El `filter` se queda en la palabra padre, así que al bajar la `opacity` de una letra hija esa letra pierde también su halo, sin animar `filter`.
- **Alternativa**: envolver solo unas pocas letras fijas. Se descarta porque la pieza tiene que ser aleatoria.

### 2. Planificador puro + hook

`src/components/neonFlicker.ts` exporta funciones puras que reciben `random: () => number` y el tiempo transcurrido:

- `nextDelay(random)`: espera hasta la próxima ráfaga, uniforme entre 4 y 15 s.
- `planBurst(random, { elapsedMs, fusedIndex })` devuelve `{ piece, pattern, fuses }`:
  - `piece` se elige al azar entre las piezas que no están fundidas.
  - `pattern` es uno de los patrones de ráfaga.
  - `fuses` es `true` solo si la pieza es fusible, `elapsedMs >= 30_000`, no hay ninguna fundida y `random() < FUSE_CHANCE`.

`FUSE_CHANCE = 0.03`. Con 13 de 15 piezas fusibles y una ráfaga cada ~9,5 s, sale una media de unos 6 minutos hasta el primer fundido: lo bastante raro para sorprender.

`useNeonFlicker({ random = Math.random, now = performance.now })` en `NeonSign`:

- Encadena `setTimeout` y guarda `fusedIndex` y `attempts` en estado de React.
- Expone `onPieceClick(index)` y refs para las piezas.
- Al desmontar limpia el temporizador.
- Con `document.hidden` no programa nada: en `visibilitychange` cancela y, al volver, programa una espera nueva. Así no se acumulan ráfagas.
- Antes de cada ráfaga lee `prefersReducedMotion()` y `getComputedStyle(document.documentElement).getPropertyValue('--decor')`. Con movimiento reducido o `--decor` igual a 0 se salta la ráfaga y no funde nada, pero sigue programando la siguiente. Así, al salir de una época clara vuelve a parpadear sin tener que duplicar en JS la lista de épocas claras.
- `NeonSign` acepta `random` y `now` opcionales solo para los tests; `Layout` no los pasa.
- **Alternativa**: solo CSS, con keyframes irregulares y duraciones coprimas. Se descarta porque no permite azar real en la pieza, ni la regla de "una fundida", ni el retraso de 30 s.

### 3. Animación con Web Animations API, estado en clases

- Ráfagas e intentos se dibujan con `element.animate(keyframes, { duration })` sobre `opacity`. Sirve tanto para las ráfagas como para relanzar el chispazo en cada clic: se cancela la animación anterior de esa pieza y se lanza la nueva.
- El estado persistente es una clase: `.neon-letter.is-fused` (opacidad del tubo apagado, ~0,22, `cursor: pointer` y `touch-action: manipulation`). La clase la pone React desde `fusedIndex`, así que la animación es solo cosmética y el estado no depende de que termine.
- Si `element.animate` no existe (jsdom), no se anima, pero los estados cambian igual. En una ráfaga que funde, la clase se aplica al empezar la ráfaga: la animación, que tiene prioridad sobre la opacidad de la clase mientras dura, sigue mostrando el chisporroteo, y así no hace falta un segundo temporizador ni esperar a `animation.finished`.
- **Alternativa**: clases CSS con `@keyframes` y `animationend`. Relanzar una animación en cada clic obliga a forzar un reflow, y jsdom no dispara `animationend`.

Patrones (opacidad 1 = encendida, ~0,22 = apagada; como mucho 2 destellos por ráfaga):

```
chispa     1 _ 1                     (~120 ms)
tartamudeo 1 _ 1 _ 1                 (~350 ms)
fallo      1 ____ 1 __ 1             (~900 ms)
fundido    1 _ 1 ______ (se queda)   (~400 ms, solo cuando fuses)
intento 1  _ 1 _                     (~120 ms)
intento 2  _ 1 _ 1 _                 (~350 ms)
encendido  _ 1 _ 1 _ 1111            (~450 ms, termina encendida)
```

### 4. Contador de intentos

`attempts` cuenta de 0 a 2 y no tiene plazo. Un clic en la pieza fundida suma uno, lanza el intento correspondiente y reproduce `spark-1` o `spark-2`. En el tercer clic se lanza `encendido`, suena `ignite` y se reinician `fusedIndex = null` y `attempts = 0`. Cada clic cuenta aunque el chispazo anterior no haya terminado. Los clics en otras piezas no hacen nada.

### 5. El letrero deja de ser enlace

En `Layout` el `<Link>` se sustituye por un `<p class="neon-sign-wrap ...">` con `<span class="sr-only">Back to Nostalgia</span>` y el `NeonSign` (`aria-hidden`). Se eliminan `.neon-link` y sus reglas de hover y foco, y también la `transition: filter` de `.neon-word`.

### 6. Sonidos

En `effects.ts` se añaden `spark-1`, `spark-2` e `ignite` a `EffectName` y a `EFFECTS`:

- **Intentos**: zumbido en `sawtooth` grave (~110-140 Hz), de ~0,08 s el primero y ~0,25 s el segundo, con `slideTo` para que "chisporrotee".
- **Encendido**: un zumbido corto seguido de un "ting" en `triangle` agudo.

`NeonSign` llama a `useAudio().playEffect`. El clic ya ocurre después de la primera interacción, así que el audio está desbloqueado. Los parpadeos aleatorios no llaman al audio.

### 7. Botón "Inicio" en `Layout`, según la ruta

- La fila superior pasa a `justify-between`. A la izquierda va un `<Link to="/" aria-label="Volver al inicio">` con un chevron y el texto "Inicio", con el mismo aspecto que `AudioControls` (pastilla `border-line/80 bg-bg/60`, misma altura) para que la fila quede equilibrada. A la derecha sigue `AudioControls`.
- Se muestra si `pathname !== '/'` y `pathname` no empieza por `/jugar`. Cuando no se muestra, un hueco vacío mantiene los controles de audio a la derecha.
- Siempre lleva a `/`, nunca a `navigate(-1)`: con un enlace directo o la PWA no hay historial y "atrás" podría sacar al jugador de la web.
- En los dos errores de `PlayPage` (`auth.status === 'error'` y `view.phase === 'error'`) se añade un `ButtonLink to="/" variant="secondary"` "Volver al inicio" junto a "Reintentar".
- **Alternativa**: que `PlayPage` oculte el botón de la cabecera mediante un contexto según la fase. Se descarta porque es maquinaria nueva para un caso raro, y la salida en los errores ya lo cubre.

## Risks / Trade-offs

- [Partir "NOSTALGIA" en `<span>` puede alterar el kerning de la cursiva] → Los `<span>` no cambian fuente ni tamaño, y Chrome y Firefox dan forma al texto a través de ellos. Se compara en el navegador a 360 px y en escritorio con capturas antes y después.
- [Destellos (WCAG 2.3.1)] → Las ráfagas tienen como mucho 2 destellos y van separadas al menos 4 s. Si el jugador clica muy rápido puede encadenar más de 3 destellos por segundo, pero es una sola letra (muy por debajo del área umbral), lo provoca él y no hay parpadeo con movimiento reducido.
- [Repintar el `drop-shadow` de la palabra en cada fotograma de una ráfaga] → Las ráfagas duran menos de 1 s y llegan cada 4-15 s. Se comprueba en el navegador que no hay tirones en la animación de la carretera mientras parpadea una letra.
- [Los tests de `App` montan `Layout` y el temporizador corre de verdad] → Sin `animate` en jsdom no se anima, y el primer temporizador tarda al menos 4 s, más que cualquier test. El hook limpia el temporizador al desmontar (`cleanup`). Los tests del letrero usan temporizadores falsos.
- [Quitar el enlace del letrero rompe la costumbre de "pulsar el logo para volver"] → El botón "Inicio" está en la misma cabecera, a la vista, en todas las pantallas donde hace falta.
- [Verificar en el navegador un fundido que tarda minutos] → La verificación usa `playwright-cli run-code`: `page.clock` para adelantar el tiempo y `addInitScript` para fijar `Math.random`, sin añadir rutas de depuración al producto.

## Migration Plan

Cambio solo de frontend: se despliega con el resto de la web. Para volver atrás basta con revertir el commit.
