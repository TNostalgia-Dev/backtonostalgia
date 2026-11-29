# Proposal

## Why

La pantalla de Resultados se puede abrir sin haber terminado el reto. Entonces muestra un mensaje propio ("Todavía no has jugado…", "Termina las tres preguntas…") que repite lo que ya resuelve la portada según el estado del día. Además, quien termina la pregunta 3 del reto de ayer dentro de la gracia de las 09:00 llega a Resultados y ve el estado del reto de hoy en lugar de su viaje.

## What Changes

- Resultados solo se muestra con el reto completado. Si la partida no ha empezado, está a medias o ese día no hay reto, el jugador vuelve a la portada, como ya ocurre con la pantalla de juego.
- Desaparecen los mensajes de Resultados para la partida sin empezar o a medias, y con ellos su botón "Jugar" / "Seguir jugando".
- Al terminar la animación del viaje, Resultados muestra el reto que se acaba de jugar, aunque mientras tanto haya empezado el reto de un nuevo día.
- Mientras cargan los datos se sigue mostrando el skeleton, y un fallo de carga sigue mostrando el error con "Reintentar".

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `time-travel-results`: nuevo requisito de acceso a la pantalla final solo con el reto completado, y de que tras el viaje se muestre el reto recién jugado.
- `daily-challenge`: el escenario "Jugar desde Resultados o Estadísticas" deja de dar por hecho que Resultados tiene un "Jugar" para el reto sin empezar.

## Impact

- `src/pages/ResultsPage.tsx`: redirección a la portada y uso de la fecha del reto si se recibe.
- `src/pages/PlayPage.tsx`: la animación del viaje pasa la fecha del reto al navegar a Resultados.
- Tests: `src/pages/ResultsPage.test.tsx`, `src/App.test.tsx`, `src/pages/PrivacyPage.test.tsx`, `src/pages/PlayPage.test.tsx`; posiblemente `src/test/renderApp.tsx` para abrir una ruta con estado.
- Sin cambios en el servidor: `get_day_results` ya acepta una fecha.
