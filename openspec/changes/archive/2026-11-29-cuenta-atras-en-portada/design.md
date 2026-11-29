# Design

## Context

- La cuenta atrás de Resultados es `NextChallenge`, un componente local de `src/pages/ResultsPage.tsx`. Usa `useServerNow(offset, 1000)` y `formatDuration` de `src/game/clock.ts`, y al llegar a 0 pinta "¡Ya hay un reto nuevo!" con "Jugar" hacia `/`.
- La portada (`src/pages/HomePage.tsx`) ya llama a `getToday()`, que devuelve `next_challenge_at` y `server_now`. Pero `viewFromToday` descarta los dos en la fase `done`: solo conserva `nextChallengeAt` en `unavailable`.
- La portada ya puede repetir la consulta: un contador `attempt` en las dependencias del efecto, que usa "Reintentar".

## Goals / Non-Goals

**Goals:**
- Una sola implementación de la cuenta atrás para Resultados y la portada.
- Que, al llegar a 0, la portada vuelva a consultar el estado una sola vez, sin bucles aunque el reloj del servidor vaya por detrás.

**Non-Goals:**
- Cambiar `GameView` ni `viewFromToday`: lo usa también la máquina de juego de `/jugar`.
- Cambiar el aviso de los días sin reto (ver proposal.md).

## Decisions

### 1. `NextChallenge` pasa a `src/game/NextChallenge.tsx` con un `onReached` opcional

`NextChallenge({ at, offset, onReached? })`:
- Antes de llegar a `at` pinta lo mismo que ahora: "El próximo reto empieza en" y el `role="timer"` con `formatDuration`.
- Sin `onReached` (Resultados), al llegar a 0 se comporta como ahora: "¡Ya hay un reto nuevo!" y "Jugar".
- Con `onReached` (portada), al llegar a 0 llama a `onReached` desde un efecto y sigue pintando la cuenta atrás en 0 s.

Alternativa descartada: dos componentes, uno por pantalla. Duplicaría el texto y el estilo, y la petición es que se vea "de la misma forma".

### 2. La portada guarda `nextChallengeAt` y `offset` en su estado `Loaded`

El estado `ready` pasa a ser `{ status: 'ready'; view; nextChallengeAt; offset }`, calculado con `Date.parse(today.next_challenge_at)` y `serverOffset(today.server_now)`, como en `ResultsPage`. La tarjeta se pinta en un segundo `CrtFrame` debajo del de las reglas, solo si `view.phase === 'done'`.

Alternativa descartada: añadir esos datos a la fase `done` de `GameView`. Afectaría a la máquina de `/jugar` y a sus tests solo para un dato de la portada.

### 3. Volver a consultar con el mismo mecanismo que "Reintentar"

`onReached` en la portada hace `setLoaded({ status: 'loading' })` y `setAttempt(n => n + 1)`. Mientras llega la respuesta se ve el skeleton en el lugar de la acción y la tarjeta desaparece, como en cualquier carga. Si la consulta falla, aparecen el error y "Reintentar", como ya ocurre.

### 4. Sin bucles: `onReached` solo se dispara en la transición

`NextChallenge` llama a `onReached` solo si, en ese montaje, ha visto la cuenta atrás por encima de 0 y luego en 0. Si se monta con `at` ya pasado, no la llama. Como la nueva consulta pasa por `loading`, la tarjeta se desmonta y se vuelve a montar con los datos nuevos:
- Si el servidor da un `next_challenge_at` futuro, la cuenta atrás continúa con normalidad.
- Si el servidor sigue diciendo `done` con la misma hora ya pasada, se ve "0 min 00 s" y no se consulta de nuevo. El jugador puede recargar la página.

El `offset` nuevo corrige además el desfase del reloj con cada respuesta.

## Risks / Trade-offs

- [El reloj del dispositivo va por delante del del servidor y la consulta llega antes de que se abra el reto] → El `offset` del servidor ya compensa el desfase. Si aun así llega pronto, se queda en 0 s sin bucle (decisión 4). Es un caso raro y aceptable.
- [Parpadeo del skeleton al llegar a 0] → Dura lo que tarda una consulta. Es el mismo comportamiento que "Reintentar", así que resulta coherente con el resto de la portada.
- [Cambiar `NextChallenge` de sitio rompe Resultados] → Los tests actuales de la cuenta atrás de `ResultsPage.test.tsx` deben seguir pasando sin modificarlos.
