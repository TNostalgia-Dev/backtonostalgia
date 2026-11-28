# Design

## Context

- `/jugar` (`PlayPage`) llama a `getToday` y `viewFromToday` decide la fase. Solo un día sin empezar da la fase `ready`, que hoy pinta la pantalla "¿Preparado?" con el botón "Empezar" → `actions.start(1)`.
- `start(1)` llama a la RPC `start_question`, que arranca el reloj en el servidor y no se puede deshacer.
- `main.tsx` usa `StrictMode`: en desarrollo los efectos se ejecutan dos veces. Un segundo `start_question` fallaría con `question_in_progress`.
- La carga de `getToday` en `useGameMachine` ya tiene un indicador `active` que anula la primera ejecución del efecto en StrictMode. `retry` vuelve a lanzar esa carga.

## Goals / Non-Goals

**Goals:**
- Iniciar la pregunta 1 una sola vez, también en StrictMode, y solo si el jugador viene del botón "Jugar" de la portada.
- Que "Reintentar", tras un fallo, vuelva a intentar el inicio automático.

**Non-Goals:**
- Cambiar la reanudación de partidas a medias, el avance entre preguntas o el servidor.
- Limpiar la señal de inicio automático del historial del navegador (ver riesgos).

## Decisions

1. **Señal de inicio: estado de navegación.** El enlace de la portada navega a `/jugar` con `state: { autostart: true }` (prop `state` de `Link`, que `ButtonLink` ya reenvía porque extiende `LinkProps`). `PlayPage` lo lee con `useLocation()`.
   - Alternativa: un parámetro `?autostart=1`. Se descarta porque queda en la URL, se comparte y se puede guardar en marcadores, que es justo lo que se quiere evitar.

2. **El inicio va dentro de la carga de `useGameMachine`, no en un efecto de `PlayPage`.** `useGameMachine(api, enabled, autostart)`: en el `then` de `getToday`, si `active`, `autostart` es true y `viewFromToday(today).phase === 'ready'`, se despacha `loaded` y después se llama a `start(1)`.
   - Por qué: el indicador `active` ya evita el doble arranque en StrictMode, y `retry` vuelve a pasar por la carga sin estado extra. React agrupa ambos `dispatch`, así que no se llega a pintar la fase `ready`.
   - Alternativa: un `useEffect` en `PlayPage` con un `useRef` de guarda. Se descarta: añade estado y hay que reiniciar la guarda en "Reintentar".

3. **Fase `ready` en `PlayPage`.** Con `autostart`, se pinta "Cargando…" (red de seguridad mientras llega `starting`). Sin `autostart`, se devuelve `<Navigate to="/" replace />`. Se elimina el texto "¿Preparado?" y el botón "Empezar". `replace` evita que "atrás" devuelva al jugador a `/jugar`.

4. **Enlaces de otras pantallas.** En `NextChallenge` y en el estado sin resultados de `ResultsPage`, y en `StatsPage` sin partidas, "Jugar" pasa a `to="/"`. "Seguir jugando" (partida a medias) se queda en `/jugar`: esa fase no es `ready`, así que no redirige y reanuda directamente. Como ese `ButtonLink` comparte destino según `results`, el `to` pasa a depender de la misma condición.

5. **Texto de la portada.** "3 preguntas. 3 segundos para leer cada una y 1 minuto para responder. Escribe todas las respuestas…". El resto no cambia.

6. **Tests de `PlayPage`.** Se empieza en `/` y se pulsa el enlace "Jugar" (el flujo real), en lugar de ampliar `renderApp` para aceptar estado de navegación. Se añade un test para la redirección de `/jugar` sin señal y otro que comprueba que `startQuestion` se llama una sola vez.

## Risks / Trade-offs

- [La señal `autostart` se queda en esa entrada del historial] → Si al día siguiente el jugador vuelve con "atrás" a esa entrada, la partida nueva arrancaría sola. Es poco probable, y pulsó "Jugar" en esa entrada. Si molesta, se limpia con `navigate('.', { replace: true, state: null })` tras arrancar.
- [Se pierde el título "Reto #N" antes de jugar] → El número sigue en la pantalla de resultados y en el texto para compartir. El e2e deja de comprobar ese título antes de la primera pregunta.
- [Recargar tras un fallo de `start_question` vuelve a intentar el inicio] → Es lo esperado: el jugador ya había pulsado "Jugar".
