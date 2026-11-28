# Tasks

## 1. Cuenta atrás compartida

- [x] 1.1 Mover `NextChallenge` de `src/pages/ResultsPage.tsx` a `src/game/NextChallenge.tsx` sin cambiar su comportamiento, e importarlo desde `ResultsPage`. Verificar que los tests de cuenta atrás de `src/pages/ResultsPage.test.tsx` ("muestra la cuenta atrás…" y "cuando llega la hora, ofrece jugar el reto nuevo") pasan sin modificarlos, y `pnpm typecheck`.
- [x] 1.2 Añadir la prop opcional `onReached` (design.md, decisiones 1 y 4): con ella, al llegar a 0 se llama una sola vez y se sigue pintando el `timer` a 0, sin "¡Ya hay un reto nuevo!". Si se monta con `at` ya pasado, no se llama. Verificar con tests de `NextChallenge` en `src/game/NextChallenge.test.tsx` con temporizadores falsos: llama una vez al cruzar 0, no la llama si se monta en 0, y sin `onReached` mantiene el comportamiento de Resultados.

## 2. Cuenta atrás en la portada

- [x] 2.1 En `src/pages/HomePage.tsx`, guardar `nextChallengeAt` (`Date.parse(today.next_challenge_at)`) y `offset` (`serverOffset(today.server_now)`) en el estado `ready`, y pintar `NextChallenge` en un segundo `CrtFrame` debajo del de las reglas solo en la fase `done`. Verificar con tests en `src/pages/HomePage.test.tsx` (temporizadores falsos a 2030-03-12T09:00Z, como en `ResultsPage.test.tsx`): con `DONE` se ve "El próximo reto empieza en" y el `timer` con "23 h 00 min 00 s", y no hay `timer` sin empezar, a medias ni sin reto hoy.
- [x] 2.2 Pasar `onReached` desde la portada para volver a consultar (`setLoaded({ status: 'loading' })` + `setAttempt`). Verificar con tests en `HomePage.test.tsx`: con `getToday` devolviendo primero `DONE` y luego un día sin empezar, al avanzar 23 h + 1 s aparece "Jugar", desaparecen "Ver tus resultados" y el `timer`, y `getToday` se ha llamado 2 veces. Si la segunda respuesta sigue en `DONE` con la misma hora, al avanzar más tiempo `getToday` sigue en 2 llamadas.

## 3. Integración

- [x] 3.1 Ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`, y comprobar en el navegador (dev) que la portada con el reto completado muestra la tarjeta de la cuenta atrás con el mismo aspecto que en Resultados.
