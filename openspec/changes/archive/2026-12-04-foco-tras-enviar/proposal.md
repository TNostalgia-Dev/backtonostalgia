# Proposal

## Why

En el móvil, al tocar "Enviar" (o la sugerencia "¿Querías decir X?") el campo de respuesta pierde el foco y se cierra el teclado, así que hay que volver a tocar el campo para escribir la siguiente. Durante un minuto de respuestas rápidas, ese toque extra cuesta tiempo en cada respuesta.

## What Changes

- Tras enviar una respuesta (con el botón Enviar, con Enter o tocando la sugerencia), el foco vuelve al campo de respuesta para poder escribir la siguiente sin tocarlo.
- No se fuerza el foco de forma permanente: el jugador puede seguir moviendo el foco con Tab (p. ej. a la sugerencia) o cerrar el teclado para ver su lista.

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `answer-input`: nuevo requisito "Foco tras enviar".

## Impact

- `src/game/AnswerInput.tsx`: devolver el foco al campo en el envío del formulario y al tocar la sugerencia.
- `src/game/AnswerInput.test.tsx`: tests de foco tras enviar.
- Sin cambios de API, datos ni dependencias.
