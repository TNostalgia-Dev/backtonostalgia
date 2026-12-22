# Tasks

## 1. Posición de la vista visible en `useAppHeight`

- [x] 1.1 En `src/layout/useAppHeight.ts`, fijar también `--app-top` con `visualViewport.offsetTop` en la misma `update`, escuchar `resize` y `scroll` de `visualViewport` y, al desmontar, quitar los dos listeners y las dos variables. Actualizar el comentario de cabecera (Safari desplaza la vista además de encogerla). Verificar con `pnpm vitest run src/layout/useAppHeight.test.ts`.
- [x] 1.2 En `src/layout/useAppHeight.test.ts`, añadir `offsetTop = 0` a `FakeViewport` y un caso: con `offsetTop = 280` y un evento `scroll` (sin `resize`), `--app-top` vale `280px`; al desmontar, `--app-top` queda vacío. Verificar que el test pasa y que falla sin el cambio de 1.1.

## 2. Escenario de `/jugar` fijo a la vista visible

- [x] 2.1 En `Stage` (`src/pages/PlayPage.tsx`), cambiar la `section` a `fixed inset-x-0 top-[var(--app-top,0px)] h-[var(--app-h,100dvh)]`, manteniendo `flex flex-col` y los paddings, sin `z-index`. Actualizar el comentario de `Stage`. Verificar con `pnpm typecheck`, `pnpm lint` y `pnpm vitest run src/pages src/game`.

## 3. Comprobación en el navegador

- [x] 3.1 Con la skill verificar-en-navegador, a 360 × 640 px, entrar a `/jugar` desde el botón "Jugar" de la portada como jugador anónimo. Durante la lectura, la cuenta atrás (3, 2, 1, "¡YA!") se ve en el centro sin quedar tapada, y los controles de audio de la cabecera siguen arriba. Al acabar la lectura, el dock (anillo, campo "Tu respuesta", "Enviar") se ve abajo y el enunciado encima.
- [x] 3.2 En la misma partida, simular el desplazamiento de Safari: redefinir `window.visualViewport.offsetTop` a 200 y `height` a 360 con `Object.defineProperty` y emitir `resize` y `scroll` en `window.visualViewport` → la `section` del escenario tiene `getBoundingClientRect().top` = 200 y alto 360, y el campo "Tu respuesta" queda en su parte baja. Restaurar los valores y emitir `scroll` → `top` vuelve a 0.
- [x] 3.3 A 1280 px de ancho, enviar una respuesta válida en `/jugar` → se ve "¡Dentro!" y la palabra sale hacia el horizonte. Al cerrar una pregunta, el salto muestra el destello por encima del contenido. Abrir `/resultados` tras completar el reto (si ese día ya hay reto jugado) o la portada `/` → se ven igual que antes (su encabezado visible y sin contenido desplazado).

## Workflow follow-up

- Probar en un iPhone real: tocar por primera vez "Tu respuesta" → el dock queda justo encima del teclado sin tener que desplazar la pantalla. Quitar el foco y volver a ponerlo varias veces → siempre igual. Playwright no puede simular el teclado de iOS, así que esto queda fuera de las tareas automatizables.
- Archivar el cambio cuando esté revisado.
