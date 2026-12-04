# Design

## Context

`AnswerInput` solo enfoca el campo cuando se habilita al acabar la lectura (efecto sobre `disabled`). Al tocar el botón Enviar o el chip de sugerencia, el foco se va a ese botón y en el móvil se cierra el teclado. `disabled` no cambia al enviar, así que el problema no viene de que el campo se deshabilite.

## Goals / Non-Goals

**Goals:**
- Que el teclado del móvil siga abierto entre una respuesta y la siguiente.

**Non-Goals:**
- Foco permanente (volver a enfocar en cada `blur`): rompería el escenario "Tab con sugerencia visible", no dejaría cerrar el teclado para ver la lista y es una trampa de foco.

## Decisions

- **`inputRef.current?.focus()` síncrono al principio de `handleSubmit` y del `onClick` del chip**, antes de cualquier `await`. iOS solo abre el teclado con un `focus()` dentro del gesto del usuario; si se hace tras `await onSubmit(...)`, el gesto ya ha terminado. Alternativa descartada: enfocar al terminar `send`, que en iOS no abre el teclado.
- **`onMouseDown={(e) => { e.preventDefault(); }}` en Enviar y en el chip**: el input no llega a perder el foco al tocarlos, así que el teclado no se cierra y vuelve a abrirse (parpadeo). No sustituye al `focus()`, que sigue haciendo falta para el teclado (Enter y Espacio sobre el chip) y para los teclados de Android que cierran el teclado con la tecla "enviar".

## Risks / Trade-offs

- [El comportamiento real del teclado virtual no se puede reproducir en jsdom ni en Playwright de escritorio] → Los tests comprueban `document.activeElement`. La verificación en el navegador comprueba el foco con viewport móvil, no la apertura del teclado.
