# Proposal

## Why

Un jugador que todavía no ha terminado ningún reto y abre "Estadísticas" ve el título grande "Estadísticas", una frase suelta y un botón "Jugar". Es la única pantalla con el contenido fuera de un panel de neón, así que parece inacabada. Además, el botón promete "jugar" pero lleva a la portada, y no tiene en cuenta que el reto de hoy puede estar a medias.

## What Changes

- Sin retos terminados (`days_played === 0`), la pantalla de estadísticas muestra una sola tarjeta (el panel de neón de la app) con:
  - un título propio: "Aún no hay estadísticas";
  - una frase con lo que hay que hacer: "Termina tu primer reto para empezar tu racha.";
  - un botón "Ir al reto de hoy" que lleva a la portada, donde ya se decide si toca jugar, seguir jugando o ver los resultados.
- En ese estado, el título "Estadísticas" de la página deja de verse, aunque sigue disponible para lectores de pantalla y como título de la pestaña.
- Con al menos un reto terminado, la pantalla no cambia.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `player-progress`: el requisito "Estadísticas personales" añade el escenario del jugador sin retos completados, que ve una tarjeta con lo que tiene que hacer y un acceso al reto de hoy en lugar de las estadísticas.

## Impact

- `src/pages/StatsPage.tsx`: estado vacío dentro de un `CrtFrame` y `hideTitle` en `Page` cuando `days_played === 0`.
- `src/pages/StatsPage.test.tsx`: el test "sin retos terminados, invita a jugar" cambia de textos y de nombre del enlace.
- Sin cambios en el servidor, en las RPC ni en otras pantallas.
