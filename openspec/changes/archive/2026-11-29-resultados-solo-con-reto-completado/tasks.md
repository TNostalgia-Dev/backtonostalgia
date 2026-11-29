# Tasks

## 1. Redirección de Resultados

- [x] 1.1 En `src/pages/ResultsPage.tsx`, sustituir la rama de `completed_at == null` (mensajes "Todavía no has jugado…" / "Termina las tres preguntas…" y su `ButtonLink`) por `<Navigate to="/" replace />` (design.md, decisión 1). Verificar en `src/pages/ResultsPage.test.tsx` que los tests "sin partida…" y "con la partida a medias…" pasan a comprobar que se llega a la portada (encabezado "El reto de hoy"), y que los de skeleton y "si falla, permite reintentar" siguen pasando sin cambios.
- [x] 1.2 Ajustar los tests que abren `/resultados` con el fake por defecto: en `src/App.test.tsx`, la entrada `['/resultados', 'Resultados']` de `ROUTES` debe usar un reto completado o esperar la portada; en `src/pages/PrivacyPage.test.tsx:39`, comprobar que el pie sigue funcionando y extender el comentario de la línea 38 a `/resultados`. Verificar con `pnpm test`.

## 2. Resultados del reto recién jugado

- [x] 2.1 Ampliar `renderApp` (`src/test/renderApp.tsx`) para aceptar también una entrada de `MemoryRouter` (`{ pathname, state }`), además de la cadena actual (design.md, decisión 4). Verificar con `pnpm typecheck` que las llamadas existentes no cambian.
- [x] 2.2 En `ResultsPage`, leer `date` de `useLocation().state` y llamar a `getDayResults(date)` si es una cadena, o a `getDayResults()` si no (design.md, decisión 2). Verificar con tests en `ResultsPage.test.tsx`: con `state: { date: '2026-03-11' }`, `getDayResults` se llama con `'2026-03-11'` y se muestran esos resultados; sin `state`, se llama sin argumentos.
- [x] 2.3 En `src/pages/PlayPage.tsx`, que `TravelAnimation.onDone` navegue con `navigate('/resultados', { state: { date: challengeDate } })` (sin `state` si `challengeDate` es `null`). Verificar en `src/pages/PlayPage.test.tsx` ("partida completa…") que tras "Viajar" y la animación `getDayResults` se llama con la `challenge_date` de `getToday`, y añadir un test de la gracia: `getToday` con la fecha de ayer, partida completada y `getDayResults` devolviendo resultados solo para esa fecha → se ve la pantalla final, no la portada.

## 3. Integración

- [x] 3.1 Ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`, y `openspec validate resultados-solo-con-reto-completado --strict`. Comprobar en el navegador (dev) que `/resultados` sin jugar o a medias lleva a la portada, que "atrás" no vuelve a `/resultados` y que una partida completa termina en la pantalla final.
