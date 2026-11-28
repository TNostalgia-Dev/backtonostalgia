# Proposal

## Why

Al pulsar "Jugar" en la portada, el jugador llega a una pantalla intermedia que solo repite las reglas y obliga a pulsar "Empezar". Es un clic de más justo en el momento de mayor intención. Las reglas ya se leen en la portada, así que la partida puede empezar directamente.

## What Changes

- Pulsar "Jugar" en la portada inicia la primera pregunta al instante, sin pantalla intermedia.
- **BREAKING (UX)**: se elimina la pantalla "¿Preparado?" con el botón "Empezar".
- Entrar en `/jugar` por otra vía (URL escrita, marcador, recarga sin haber empezado) con el reto de hoy aún sin empezar redirige a la portada. Así el reloj del servidor nunca arranca sin que el jugador pulse "Jugar".
- Los enlaces "Jugar" de Resultados ("¡Ya hay un reto nuevo!" y "Todavía no has jugado el reto de hoy") y de Estadísticas (sin partidas) llevan a la portada, para que todo el mundo vea las reglas antes de empezar.
- El recuadro de información de la portada añade la regla de la fase de lectura: 3 segundos para leer cada pregunta y 1 minuto para responder.
- No cambian ni la reanudación de una partida a medias ni el enlace "Seguir jugando".

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `daily-challenge`: se añade cómo empieza la partida: desde el botón "Jugar" de la portada, sin pantalla intermedia, con redirección a la portada si se entra de otra forma con el día sin empezar.

## Impact

- `src/pages/HomePage.tsx`: texto de las reglas; el enlace "Jugar" pasa la señal de inicio automático.
- `src/pages/PlayPage.tsx` y `src/game/useGameMachine.ts`: inicio automático de la pregunta 1 y redirección; se elimina la pantalla `ready`.
- `src/pages/ResultsPage.tsx` y `src/pages/StatsPage.tsx`: destino de los enlaces "Jugar".
- Tests: `PlayPage.test.tsx`, `PlayPage.audio.test.tsx`, `ResultsPage.test.tsx`, `StatsPage.test.tsx` y `e2e/day.spec.ts`.
- Sin cambios en el servidor, en las RPC ni en las dependencias.
