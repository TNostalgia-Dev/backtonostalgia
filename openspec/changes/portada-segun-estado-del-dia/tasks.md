# Tasks

## 1. Portada según el estado del día

- [x] 1.1 En `HomePage`, cargar el estado del día con `useAuth` + `useGameApi().getToday()` siguiendo el patrón de `ResultsPage` (`auth.status === 'ready'`, indicador `active`, contador de reintento) y calcular la fase con `viewFromToday`. Verificar con `pnpm typecheck`.
- [x] 1.2 Pintar la acción según la fase: "Jugar" (`/jugar` con `autostart`) en `ready`, "Seguir jugando" (`/jugar`) en `question`/`reveal`, "Ver tus resultados" (`/resultados`) en `done` y el aviso "Hoy no hay reto. El siguiente empieza el …" sin botón en `unavailable`. Verificar con tests en `src/pages/HomePage.test.tsx` (uno por fase, usando `fakeGameApi` y `today()`/`attempt()` de `gameData`).
- [x] 1.3 Pintar `LoadingStatus` + `SkeletonBlock` en el hueco de la acción mientras carga (o la sesión no está lista), y `role="alert"` + "Reintentar" si falla `getToday` (reintenta la consulta) o la sesión (`auth.retry`). Verificar con tests en `HomePage.test.tsx`: sin botón "Jugar" durante la carga, error y reintento con éxito, error de sesión sin llamar a `getToday`.

## 2. Pantalla de juego solo para la partida

- [x] 2.1 En `PlayPage`, redirigir a `/` con `<Navigate replace />` también en `done` y `unavailable`, y eliminar sus dos `case` con mensajes. Verificar con `pnpm typecheck` y `pnpm lint`.
- [x] 2.2 Adaptar `PlayPage.test.tsx`: `playFromHome` espera el enlace "Jugar" con `findByRole`. "Si ya jugó hoy" y "sin reto hoy" comprueban que `/jugar` acaba en la portada con "Ver tus resultados" o con el aviso de sin reto. Los tests de fallo de `getToday` y de sesión pasan a `HomePage.test.tsx` (o se reescriben para el fallo en `/jugar` tras la portada). Revisar `PlayPage.audio.test.tsx`. Verificar que `pnpm test` pasa.

## 3. Integración

- [ ] 3.1 En `e2e/day.spec.ts`, el paso "Volver" abre `/jugar`, espera la portada con "Ver tus resultados", lo pulsa y comprueba los resultados. Verificar que el e2e del día completo pasa.
- [ ] 3.2 Ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`, y comprobar en el navegador (dev, con StrictMode) la portada en los estados sin empezar, a medias y completado, y que `/jugar` con el día completado vuelve a la portada.
