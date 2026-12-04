# Proposal

## Why

Hoy la sugerencia de autocompletado se pide mientras el jugador escribe, tras 200 ms sin teclear. El chip "¿Querías decir X?" aparece y desaparece a media palabra, distrae y genera una consulta al servidor por cada pausa. Además, la sugerencia por prefijo ("carte" → "Cartera") da pistas aunque el jugador no se haya equivocado. Queremos que la ayuda llegue solo cuando hace falta: al enviar una respuesta que no está en la lista.

## What Changes

- La sugerencia deja de pedirse mientras se escribe (se quita el debounce de 200 ms y la cancelación por tecla). Se pide **solo** al enviar, y solo si el servidor responde que la respuesta no es válida.
- Si hay sugerencia, el campo se rellena con ella (en lugar de devolver el texto erróneo) y aparece el chip "¿Querías decir X?". El jugador la envía con "Enviar" o tocando el chip. Si ya había empezado a escribir otra cosa, no se le pisa el texto.
- Con sugerencia no hay señal de error: ni "No está en la lista", ni borde rojo, ni temblor, ni sonido de error.
- Sin sugerencia, todo sigue como hoy: aviso "No está en la lista" y el texto vuelve al campo para corregirlo.
- **BREAKING (comportamiento de UI)**: Tab ya no acepta la sugerencia. Vuelve a mover el foco como siempre y el chip deja de mostrar "(Tab)".

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `answer-input`: el requisito "Sugerencia de autocompletado" pasa de "mientras el jugador escribe" a "al enviar una respuesta no válida", con el campo relleno y sin Tab. El escenario "Plural no listado" del requisito de normalización se reescribe con el nuevo flujo.

## Impact

- `src/game/AnswerInput.tsx`: se quitan el `useEffect` del debounce, `SUGGEST_DEBOUNCE_MS`, `MIN_SUGGEST_LENGTH`, `handleKeyDown` y "(Tab)". La sugerencia se pide en la rama `invalid` de `send()`.
- `src/game/AnswerInput.test.tsx`: se reescriben las pruebas de sugerencias.
- Sin cambios en el servidor (`suggest_answer`), en `GameApi`, en `useGameMachine` ni en `PlayPage`. El límite de 150 consultas por intento sigue sobrando.
- Menos tráfico: como mucho una consulta de sugerencia por respuesta fallida.
