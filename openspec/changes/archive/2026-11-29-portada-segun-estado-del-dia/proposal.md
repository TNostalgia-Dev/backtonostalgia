# Proposal

## Why

La portada muestra siempre "Jugar", aunque el jugador ya haya completado el reto de hoy. Solo al pulsarlo descubre, en `/jugar`, el mensaje "Ya has jugado el reto de hoy…" y un segundo botón para ver sus resultados. La portada debe decir desde el principio qué puede hacer el jugador hoy.

## What Changes

- La portada consulta el estado del día del jugador al abrirse y su acción principal depende de él:
  - Reto sin empezar → "Jugar" (como hoy: empieza la pregunta 1 directamente).
  - Partida a medias (pregunta en curso o revelada) → "Seguir jugando", que retoma la partida.
  - Reto completado → "Ver tus resultados", que lleva a `/resultados`.
  - Hoy no hay reto → el mensaje "Hoy no hay reto. El siguiente empieza el …", sin botón.
- Mientras se consulta, la portada muestra un skeleton en lugar de la acción. Si la consulta falla (o no se puede crear la sesión), muestra el error y "Reintentar".
- **BREAKING (comportamiento visible)**: `/jugar` deja de mostrar los mensajes "Ya has jugado el reto de hoy…" y "Hoy no hay reto…". En esos casos redirige a la portada, igual que ya hace con el día sin empezar. Los errores durante la partida siguen mostrándose en `/jugar`.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `daily-challenge`: la portada muestra la acción que corresponde al estado del día (jugar, seguir, ver resultados o aviso de que no hay reto), con carga y error propios. La pantalla de juego solo muestra la partida y redirige a la portada cuando no hay nada que jugar. El requisito "Una partida por jugador y día" pasa a describir el acceso a los resultados desde la portada.

## Impact

- `src/pages/HomePage.tsx`: carga del estado del día y acción según la fase.
- `src/pages/PlayPage.tsx`: las fases `done` y `unavailable` pasan a redirigir a `/`.
- Tests: `PlayPage.test.tsx` (ya jugado, sin reto, errores de carga y de sesión, que ahora se ven en la portada), un test nuevo de la portada y `e2e/day.spec.ts` (el paso final "volver" usa `/jugar`).
- Una llamada más a `get_today` al pasar de la portada a `/jugar`. Sin cambios en el servidor ni en las RPC.
