# Proposal

## Why

La partida funciona, pero se ve como un formulario dentro de un panel CRT: lista de respuestas, botón "Terminar", un revelado en tabla y un contador de años al final. La crítica de diseño le dio un 19/40 y la referencia del juego, krillion.io, demuestra que su identidad está en el movimiento: un mundo continuo, un HUD mínimo, un dock de una fila y un revelado con suspense en el que la puntuación se convierte en distancia. Queremos que Back to Nostalgia se sienta vivo manteniendo el neón retro y la esencia de viajar atrás en el tiempo.

## What Changes

- **Portada a pantalla completa**: la primera pantalla muestra solo el letrero, un lema corto y la acción principal. Al hacer scroll aparecen cómo se juega, la escala de rarezas y cómo funciona el viaje en el tiempo.
- **Pantalla de juego despejada**: en `/jugar` desaparecen el letrero y el pie de página. Se ven un HUD (año alcanzado, una marca por pregunta, puntos), la tarjeta del enunciado con el aviso de lectura y un dock de una fila (anillo de tiempo, campo y botón, con barra de tiempo). Los últimos 10 segundos se marcan en rojo.
- **BREAKING (flujo)**: se elimina el botón "Terminar". Cada pregunta solo se cierra al agotarse el tiempo.
- **Incertidumbre al responder**: deja de verse la lista de respuestas aceptadas. Al enviar, el jugador sabe si la respuesta ha entrado (y cuántas lleva), nunca su rareza.
- **Revelado como cielo de estrellas**: al cerrarse la pregunta, cada respuesta aceptada se enciende como una estrella cuyo brillo y color dependen de su rareza, de la más común a la más rara, con una pausa antes de la mejor. Después aparece un titular con el mejor nivel, los puntos y los años que retrocede. La Reliquia no encontrada se sigue mostrando.
- **BREAKING (viaje)**: el viaje en el tiempo pasa a ser progresivo. El botón "Viajar" sustituye a "Siguiente". Al pulsarlo, las estrellas se estiran en estelas, la autopista acelera y el año del HUD retrocede los puntos de esa pregunta. Tras la tercera pregunta, el salto termina en la llegada al año de destino y lleva a Resultados. Sustituye al contador de años final.
- **Movimiento reducido**: sin estelas ni aceleración; las estrellas aparecen ya colocadas y el año cambia sin animación.
- Se añade la librería de animación `motion`. El cielo de estrellas pasa a dibujarse en canvas.
- `/resultados` no cambia en este cambio.

## Capabilities

### New Capabilities
- `game-stage`: escenario de la partida en `/jugar`: HUD, dock de respuesta, aviso de lectura y de últimos segundos, revelado de cada pregunta como estrellas, salto entre preguntas con estelas y aceleración, llegada final, reanudación del escenario y comportamiento con movimiento reducido.

### Modified Capabilities
- `daily-challenge`: se elimina "Terminar una pregunta antes de tiempo"; el avance entre preguntas pasa a hacerse con "Viajar"; la portada pasa a ser una primera pantalla con lema corto y la información detallada al hacer scroll (reglas y cuenta atrás tras completar el reto).
- `answer-input`: las respuestas aceptadas dejan de mostrarse en una lista durante la pregunta; el aviso de aceptación no muestra la respuesta como entrada de lista.
- `rarity-scoring`: durante la pregunta abierta el jugador solo ve cuántas respuestas lleva, no su texto en una lista.
- `time-travel-results`: la animación de viaje deja de ser un contador único al final y pasa a ser un salto por pregunta que termina en la llegada al año de destino.
- `brand-header`: el letrero de neón se muestra en todas las pantallas salvo en `/jugar`.
- `page-title`: el escenario de la portada sin tarjeta de título se describe con la nueva primera pantalla.

## Impact

- **Código**: `src/pages/PlayPage.tsx` (pantallas de pregunta, revelado y viaje), `src/pages/HomePage.tsx`, `src/layout/Layout.tsx` (letrero y pie según la ruta), `src/layout/Starfield.tsx` (a canvas), `src/layout/NeonRoad.tsx` (velocidad variable), `src/game/AnswerInput.tsx` (sin lista, nuevo aviso), `src/game/QuestionReveal.tsx` y `src/game/TravelAnimation.tsx` (sustituidos por el revelado de estrellas y el salto), `src/game/machine.ts` y `src/game/useGameMachine.ts` (sin "Terminar", fase de salto, años acumulados), `src/game/Countdown.tsx`, `src/index.css`.
- **Tests**: `PlayPage.test.tsx`, `PlayPage.audio.test.tsx`, `TravelAnimation.test.tsx`, `AnswerInput.test.tsx`, `HomePage.test.tsx`, `machine.test.ts`, `useGameMachine.test.ts` y `e2e/day.spec.ts` (usan "Terminar", "Siguiente" y la lista "Respuestas aceptadas").
- **Dependencias**: nueva dependencia `motion`.
- **Servidor**: sin cambios en la base de datos ni en las RPC. `finish_question` se sigue llamando al agotarse el tiempo, y los puntos por pregunta ya llegan en `reveal.points`.
