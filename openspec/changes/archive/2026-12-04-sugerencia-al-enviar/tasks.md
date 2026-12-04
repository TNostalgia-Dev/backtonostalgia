# Tasks

## 1. Sugerencia al enviar en AnswerInput

- [x] 1.1 En `src/game/AnswerInput.tsx`, borrar el `useEffect` del debounce, `SUGGEST_DEBOUNCE_MS`, `MIN_SUGGEST_LENGTH`, `handleKeyDown` (y el `onKeyDown` del input) y el `<span>(Tab)</span>` del chip. Actualizar el comentario de cabecera. Verificar con `pnpm exec tsc --noEmit` que no queda ninguna referencia.
- [x] 1.2 En la rama `invalid` de `send()`, cancelar la consulta anterior (`AbortController` en un `ref`, que también se aborta al desmontar), llamar a `onSuggest(normalize(answer), signal)` (un fallo cuenta como `null`) y, si la consulta no se ha cancelado, hacer lo siguiente (design, decisiones 2-5):
  - con sugerencia: `setText(current => current === '' ? label : current)`, `setSuggested({ forText: normalize(label), label })` y ningún aviso ni `onFeedback`;
  - sin sugerencia: el comportamiento de hoy (aviso `invalid`, `onFeedback('invalid')` y el texto vuelve al campo si está vacío).

  Se verifica con las pruebas de 1.3.
- [x] 1.3 Reescribir el bloque "sugerencias" de `src/game/AnswerInput.test.tsx` según los escenarios de la spec y verificar que `pnpm test src/game/AnswerInput.test.tsx` pasa. Las pruebas:
  - enviar "cartet" con sugerencia "Cartera" → el campo vale "Cartera", se ve el botón "¿Querías decir Cartera?", el estado no dice "No está en la lista" y el input no tiene `aria-invalid`; pulsar "Enviar" → "Cartera" aparece en la lista;
  - tocar el chip envía la sugerencia;
  - escribir sin enviar no llama a `onSuggest`;
  - una respuesta aceptada o repetida no llama a `onSuggest`;
  - sin sugerencia (`null` o promesa rechazada): "No está en la lista" y el campo conserva el texto;
  - si el jugador escribe "lla" antes de que llegue la sugerencia, el campo conserva "lla" y no hay chip;
  - editar el texto sugerido oculta el chip;
  - con el chip visible, Tab mueve el foco y no envía nada.

  Quitar la importación de `SUGGEST_DEBOUNCE_MS`.
- [x] 1.4 Verificar que `pnpm test`, `pnpm lint` y `pnpm exec tsc --noEmit` pasan en todo el proyecto. Ninguna otra prueba usa la sugerencia: `fakeGameApi` y `PlayPage` no cambian.

## 2. Comprobación en el navegador

- [x] 2.1 Con `pnpm dev`, abrir http://localhost:5173/jugar como jugador anónimo y empezar la pregunta 1. Escribir despacio 6 letras sin enviar y comprobar en las peticiones de red que no hay ninguna llamada a `suggest_answer`.
- [x] 2.2 En la misma pregunta, enviar una errata (una letra cambiada) de una respuesta probable para el enunciado; si no aparece el chip, probar con otra. Comprobar que el campo contiene la respuesta corregida, que se ve el botón "¿Querías decir …?" sin "(Tab)" y que no aparece "No está en la lista". Después, pulsar "Enviar" → la respuesta aparece en "Tus respuestas". Guardar una captura.
- [x] 2.3 Enviar "xyz" → se ve "No está en la lista", el campo conserva "xyz" y no hay chip.
