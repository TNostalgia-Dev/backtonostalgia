# Design

## Context

La decisión 8 de `juego-vivo` le da a la pantalla de juego el alto `var(--app-h)`, que `useAppHeight` (en `Layout`) fija con `visualViewport.height` en cada `resize`. En Safari de iPhone, abrir el teclado no encoge el viewport de layout. Lo que hace es desplazar la vista visible dentro de él (`visualViewport.offsetTop > 0`) para enseñar el campo. Como el escenario es un bloque normal arriba del documento, al encoger se queda arriba del layout, mientras la vista se ha ido hacia abajo. El resultado es que el dock aparece arriba del todo, con un hueco vacío. Al quitar y volver a poner el foco, el resultado depende del orden en que lleguen el `resize` y el desplazamiento de Safari. Ver proposal.md (Why).

En Chrome para Android no pasa: `interactive-widget=resizes-content` encoge el layout y `offsetTop` se queda en 0.

## Goals / Non-Goals

**Goals:**
- Que el escenario de `/jugar` ocupe siempre exactamente la vista visible: alto y posición.
- Que no dependa del orden de los eventos del navegador.

**Non-Goals:**
- Cambiar `ArrivalStage` o `ResultsPage`: no tienen campo de texto y en ellas `offsetTop` vale 0.
- Tocar `AnswerInput` ni la gestión del foco.

## Decisions

### 1. `--app-top` junto a `--app-h`, en el mismo hook
`useAppHeight` pasa a fijar también `--app-top = visualViewport.offsetTop` con la misma función `update`. Escucha `resize` y además `scroll` de `visualViewport`, porque Safari desplaza la vista sin cambiar su alto y entonces solo llega `scroll`. Al desmontar quita las dos variables y los dos listeners.

- *Alternativa: `window.scrollTo(0, 0)` en `resize`.* Descartada: pelea con Safari, que vuelve a desplazar la vista al mover el caret, y puede verse un salto de un frame.
- *Alternativa: `focus({ preventScroll: true })`.* Descartada: el desplazamiento lo provoca el teclado, no `focus()`, y el primer foco en iOS viene del toque del usuario.

### 2. El escenario de `/jugar`, fijo a la vista visible
`Stage` (en `PlayPage.tsx`) pasa a `fixed inset-x-0 top-[var(--app-top,0px)] h-[var(--app-h,100dvh)]`. Un elemento fijo se coloca respecto al viewport de layout, así que `top = offsetTop` lo pone justo en el borde superior de la vista visible. Si Safari desplaza la vista, el escenario la sigue. El documento deja de tener altura propia en `/jugar`, y eso además evita que el jugador pueda arrastrar la página.

- *Alternativa: aplicar `translateY(var(--app-top))` sin `fixed`.* Descartada: el documento seguiría pudiendo desplazarse, y `scrollY` y `offsetTop` se sumarían.

### 3. Capas
`position: fixed` crea un contexto de apilamiento. La cuenta atrás de `QuestionStage` (`fixed inset-0 z-10`) queda dentro del escenario, y la cabecera flotante (`z-20`), por encima. La escena (`.scene`, `z-index: -1`) sigue detrás. No se le da `z-index` al escenario.

## Risks / Trade-offs

- [La cuenta atrás (`z-10`) deja de quedar por encima de la cabecera (`z-20`)] → No se solapan: la cuenta atrás está en el centro y la cabecera arriba. Se comprueba en el navegador durante la lectura.
- [El destello `.warp-flash` deja de quedar por encima] → Tiene `z-index: 40` en el contexto raíz y el escenario no lleva `z-index`, así que sigue encima. Se comprueba que el salto se ve sobre el contenido.
- [No se puede reproducir el teclado de iOS con Playwright] → Test unitario del hook con un `visualViewport` falso que emite `scroll` con `offsetTop`. En el navegador, se redefine `offsetTop` y se emite `scroll` a mano, y se comprueba que el escenario se mueve. La prueba final es en un iPhone real.

## Migration Plan

Solo frontend. Para volver atrás basta con revertir el commit.
