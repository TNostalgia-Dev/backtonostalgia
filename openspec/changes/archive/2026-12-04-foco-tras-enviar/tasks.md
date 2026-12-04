# Tasks

## 1. Foco tras enviar

- [x] 1.1 En `src/game/AnswerInput.test.tsx`, añadir tests del requisito "Foco tras enviar": tras `user.click` en Enviar con "cartera" el campo está vacío y es `document.activeElement`; lo mismo con Enter; tras tocar la sugerencia "Cartera" el foco está en el campo; tras enviar "xyz" con el botón el campo conserva "xyz" y tiene el foco. Verificar que los tests del botón y del chip fallan con el código actual (`pnpm test AnswerInput`)
- [x] 1.2 En `src/game/AnswerInput.tsx`, llamar a `inputRef.current?.focus()` de forma síncrona al principio de `handleSubmit` y del `onClick` del chip (antes de cualquier `await`), y añadir `onMouseDown` con `preventDefault()` al botón Enviar y al chip. Verificar que pasan los tests de 1.1 y el resto de `AnswerInput.test.tsx`, incluido "Tab con sugerencia visible"
- [x] 1.3 Actualizar el comentario de cabecera de `AnswerInput.tsx` para mencionar que el foco vuelve al campo tras enviar, y verificar que `pnpm lint` y `pnpm typecheck` pasan

## 2. Verificación en el navegador

- [x] 2.1 Con playwright-cli y viewport móvil (390x844) contra `pnpm dev`: abrir `/`, pulsar "Jugar", esperar a que el campo "Tu respuesta" se habilite, escribir una respuesta y pulsar el botón "Enviar" → el campo "Tu respuesta" está vacío y es el elemento activo (`document.activeElement.id === 'answer'`); escribir otra y pulsar Enter → el campo sigue siendo el elemento activo. La apertura real del teclado virtual no se puede reproducir con Playwright; queda cubierta por el `focus()` síncrono dentro del gesto (ver design.md)
