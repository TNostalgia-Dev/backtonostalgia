# Tasks

## 1. Inicio automático en la partida

- [x] 1.1 Añadir el parámetro `autostart` a `useGameMachine`: en el `then` de `getToday`, si `active`, `autostart` y `viewFromToday(today).phase === 'ready'`, despachar `loaded` y llamar a `start(1)`. Verificar con un test de `PlayPage` que `startQuestion` se llama una sola vez al entrar desde la portada.
- [x] 1.2 En `PlayPage`, leer `location.state?.autostart` con `useLocation()` y pasarlo a `useGameMachine`. En la fase `ready`, pintar "Cargando…" si hay `autostart` y `<Navigate to="/" replace />` si no; eliminar "¿Preparado?" y "Empezar". Verificar con un test que `/jugar` sin señal y con el día sin empezar acaba en la portada sin llamar a `startQuestion`.
- [x] 1.3 Adaptar `PlayPage.test.tsx` y `PlayPage.audio.test.tsx`: `startGame` empieza en `/` y pulsa el enlace "Jugar"; quitar o reescribir "muestra el número del reto antes de empezar" y los tests de error/reintento que esperan el botón "Empezar". Verificar que `pnpm test` pasa.

## 2. Portada y enlaces

- [x] 2.1 En `HomePage`, cambiar el texto a "3 preguntas. 3 segundos para leer cada una y 1 minuto para responder…" y añadir `state={{ autostart: true }}` al enlace "Jugar". Verificar con un test que la portada muestra la regla de los 3 segundos.
- [x] 2.2 En `ResultsPage`, `NextChallenge` y el estado sin resultados llevan "Jugar" a `/`; "Seguir jugando" se mantiene en `/jugar`. En `StatsPage` sin partidas, "Jugar" lleva a `/`. Actualizar `ResultsPage.test.tsx:167` y `StatsPage.test.tsx:79` para que esperen `href="/"`, y verificar que pasan.

## 3. Integración

- [x] 3.1 En `e2e/day.spec.ts`, quitar el clic en "Empezar" y la comprobación del título "Reto #1" antes de la primera pregunta. Verificar que el e2e del día completo pasa.
- [x] 3.2 Ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`, y comprobar en el navegador, con StrictMode en desarrollo, que "Jugar" en la portada lleva a la fase de lectura sin errores de `question_in_progress`.
