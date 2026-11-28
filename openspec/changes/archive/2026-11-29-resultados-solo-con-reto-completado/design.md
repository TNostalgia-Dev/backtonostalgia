# Design

## Context

- `ResultsPage` carga a la vez `getDayResults()` y `getToday()`. Si `completed_at` es `null`, pinta un mensaje con un enlace a `/` (sin partida) o a `/jugar` (a medias).
- `PlayPage` ya redirige a la portada con `<Navigate to="/" replace />` cuando no hay nada que jugar. Es el patrón que se reutiliza aquí.
- `get_day_results(p_date default null)` usa `private.active_date(uid)` cuando no recibe fecha. Esa función devuelve ayer solo mientras la partida de ayer siga **abierta** y no hayan pasado los 15 minutos de gracia. Al cerrarse la pregunta 3, la partida queda completada y `active_date` pasa a devolver hoy. Por eso, tras el viaje, `getDayResults()` sin fecha devuelve el reto de hoy (`null`), no el que se acaba de jugar.
- `useGameMachine` expone `challengeDate`, que sale de `get_today` al montar `PlayPage`. Durante la gracia es la fecha de ayer y no cambia mientras dura la partida.
- `GameApi.getDayResults(date?)` ya admite la fecha (`src/game/gameApi.ts:56`).

## Goals / Non-Goals

**Goals:**
- Que la portada sea el único sitio que decide qué hacer según el estado del día. Resultados solo pinta el viaje completado.
- Que tras el viaje se vea siempre el reto recién jugado.

**Non-Goals:**
- Ver resultados de días anteriores entrando por la URL (por ejemplo, `/resultados?fecha=…`).
- Cambiar el servidor o `active_date`.
- Cambiar la pantalla de Resultados cuando el reto está completado.

## Decisions

1. **Redirigir en el render con `<Navigate to="/" replace />`** cuando `results === null` o `results.completed_at == null`, una vez cargados los datos. Sustituye por completo la rama actual del mensaje. Es igual que en `PlayPage`, y `replace` evita que "atrás" devuelva a una pantalla que vuelve a redirigir.
   - *Alternativa:* un guard de ruta en `App.tsx` o un loader. Se descarta porque obligaría a cargar los datos dos veces o a cambiar el router por una sola ruta.

2. **Pasar la fecha del reto en el `state` de la navegación**: `navigate('/resultados', { state: { date: challengeDate } })` en `TravelAnimation.onDone`. `ResultsPage` la lee de `useLocation().state` y llama a `getDayResults(date)` si es una cadena, o a `getDayResults()` si no. Si `challengeDate` es `null`, no se pasa nada.
   - *Alternativa:* poner la fecha en la URL (`/resultados?fecha=2026-11-28`). Se descarta porque añade una dirección pública que habría que validar y que permitiría abrir días pasados, algo fuera de alcance.
   - *Alternativa:* cambiar `active_date` para que siga devolviendo ayer tras completarse. Se descarta porque afectaría a `get_today` y a la portada, que deben pasar ya al reto de hoy.
   - Con `BrowserRouter`, el `state` se mantiene al recargar la página, así que recargar justo después del viaje sigue mostrando ese reto. Es lo esperado.

3. **Errores y carga sin cambios**: el skeleton y el error con "Reintentar" se mantienen. Un fallo no redirige, porque no sabemos el estado del reto.

4. **Tests con estado en la ruta**: `renderApp` acepta hoy un `path: string`. Para probar el `state`, se amplía para aceptar también una entrada de `MemoryRouter` (`{ pathname, state }`), sin cambiar a quien ya la llama con una cadena.

## Risks / Trade-offs

- [El `state` lo puede manipular cualquiera desde el historial] → Solo cambia qué día se consulta, y el servidor solo devuelve partidas del propio jugador. Sin el reto completado, se redirige igualmente.
- [Tests que daban por hecho que `/resultados` siempre pinta el título "Resultados"] → Se ajustan `App.test.tsx` y `PrivacyPage.test.tsx` para usar un reto completado o para esperar la portada.
