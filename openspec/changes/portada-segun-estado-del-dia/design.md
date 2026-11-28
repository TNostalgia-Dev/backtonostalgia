# Design

## Context

- `HomePage` no consulta nada: pinta las reglas y un `ButtonLink` fijo "Jugar" a `/jugar` con `state={{ autostart: true }}`.
- `viewFromToday(today)` (`src/game/machine.ts`) ya traduce la respuesta de `get_today` en una fase: `ready`, `question`, `reveal`, `done` o `unavailable`.
- `ResultsPage` ya resuelve el mismo patrón de carga: espera a `auth.status === 'ready'`, lanza `api.getToday()` con un indicador `active` y repite con un contador `attempt` al pulsar "Reintentar".
- `PlayPage` ya redirige a `/` con `<Navigate replace />` en la fase `ready` sin `autostart`. Hoy pinta mensajes propios en `done` y `unavailable`.
- La spec `loading-states` pide un skeleton con `LoadingStatus` (estado accesible «Cargando…») y bloques `SkeletonBlock`.

## Goals / Non-Goals

**Goals:**
- Que la acción de la portada salga de la misma función que decide la fase de `/jugar` (`viewFromToday`), para que las dos pantallas no se contradigan.
- Que `/jugar` solo tenga fases de partida o de error.

**Non-Goals:**
- Compartir o cachear la respuesta de `get_today` entre la portada y `/jugar`.
- Refrescar la portada si cambia el día (09:00) mientras está abierta.
- Cambiar `ResultsPage`, `StatsPage` ni el servidor.

## Decisions

1. **La portada llama a `getToday` directamente, como `ResultsPage`.** El estado local es `loading | error | ready(view)`, y `view = viewFromToday(today)`. "Reintentar" incrementa un contador que relanza el efecto.
   - Alternativa: reutilizar `useGameMachine` en la portada. Se descarta porque arrastra acciones de partida, `autostart` y el reloj, y la portada solo necesita la fase.
   - Alternativa: un contexto que cachee `get_today` para `/jugar`. Se descarta porque es una llamada barata y `/jugar` necesita igualmente datos frescos (reanudar con el tiempo restante).

2. **De fase a acción.** Es un `switch` sobre `view.phase` en `HomePage`:
   - `ready` → `ButtonLink` "Jugar" a `/jugar` con `state={{ autostart: true }}`, sin cambios.
   - `question` | `reveal` → `ButtonLink` "Seguir jugando" a `/jugar`, sin `autostart`: la fase no es `ready`, así que `/jugar` reanuda sin redirigir. Es el mismo texto que ya usa `/resultados`.
   - `done` → `ButtonLink` "Ver tus resultados" a `/resultados`.
   - `unavailable` → párrafo "Hoy no hay reto. El siguiente empieza el …", con el mismo formato `toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' })` que tiene hoy `PlayPage`, que se mueve a la portada.
   - `viewFromToday` nunca devuelve `loading`, `starting`, `travel` ni `error`. Para que TypeScript dé el `switch` por completo, esas fases caen en la rama de `ready`.

3. **Carga y errores dentro del panel de la portada.** Las reglas y la lista de rarezas se pintan siempre. Solo el hueco de la acción cambia:
   - Cargando (o sesión aún sin resolver): `LoadingStatus` con un `SkeletonBlock` del tamaño del botón (`h-12 w-32`).
   - Error de `getToday`: `<p role="alert">` con el mensaje (`GameFailure.message` o el genérico de conexión) y `Button` "Reintentar".
   - Error de sesión (`auth.status === 'error'`): el mismo bloque, con `auth.error` y `auth.retry`.

4. **`/jugar` redirige en `done` y `unavailable`.** La condición actual pasa a ser `(view.phase === 'ready' && !autostart) || view.phase === 'done' || view.phase === 'unavailable'` → `<Navigate to="/" replace />`. Se eliminan los dos `case` con mensajes. `error` se queda en `/jugar`.

5. **Tests.**
   - `HomePage.test.tsx` nuevo, con `renderApp('/')` y `fakeGameApi`: un caso por acción (sin empezar, a medias, completado, sin reto), skeleton mientras carga, error con reintento y error de sesión.
   - `PlayPage.test.tsx`: `playFromHome` espera el enlace con `findByRole`. "Ya jugó" y "sin reto" pasan a comprobar que `/jugar` acaba en la portada con la acción correcta. Los tests de fallo de `getToday` y de sesión se trasladan a la portada, porque ese primer fallo ahora ocurre allí. "Muestra los errores del juego" (fallo de `startQuestion`) se queda.
   - `e2e/day.spec.ts`: el paso "volver" abre `/jugar`, espera la portada con "Ver tus resultados" y lo pulsa.

## Risks / Trade-offs

- [Dos `get_today` seguidos: portada y `/jugar`] → Se acepta. Si llegara a importar, se pasa la respuesta por el estado de navegación.
- [El estado cambia entre la portada y `/jugar`, por ejemplo si el jugador completa el reto en otro dispositivo] → `/jugar` vuelve a decidir con datos frescos. En `done` o `unavailable` devuelve a la portada, que se recarga y muestra la acción correcta.
- [Portada abierta cuando cambia el día a las 09:00] → Sigue mostrando la acción del día anterior hasta recargar. "Ver tus resultados" lleva a `/resultados`, que tiene su propia cuenta atrás, y "Jugar" se resuelve en `/jugar`. Es aceptable.
- [La portada depende ahora de la sesión y del servidor para mostrar su acción] → Con la red caída se ve un error en lugar de un "Jugar" que fallaría después. Es el comportamiento que se quiere.
