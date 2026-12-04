# Design

## Context

Todo ocurre en `src/game/AnswerInput.tsx`. Hoy un `useEffect` espera 200 ms sin teclear, llama a `onSuggest` (que llega a la RPC `suggest_answer`) y guarda `suggested = { forText, label }`. El chip solo se muestra mientras `forText` coincide con el texto normalizado del campo. `send()` vacía el campo al momento y, si la respuesta no es válida, la devuelve al campo solo si el jugador no ha empezado a escribir otra (`current === '' ? typed : current`).

## Goals / Non-Goals

**Goals:**
- Pedir la sugerencia solo en la rama `invalid` de `send()`, reutilizando `onSuggest`, el estado `suggested` y el chip tal como están.

**Non-Goals:**
- Tocar el servidor, `GameApi`, `useGameMachine` o `PlayPage`.
- Ajustar el límite de 150 consultas por intento de `suggest_answer`: ahora sobra todavía más, pero no estorba.

## Decisions

1. **Dos consultas en el cliente (submit y, si falla, suggest) en lugar de que `submit_answer` devuelva la sugerencia.** Hace falta un viaje más al servidor (unos 100 ms) solo cuando la respuesta falla, pero no hay migración ni cambio de tipos. Alternativa: añadir `suggestion` al resultado `invalid` de `submit_answer`. Se descarta mientras la espera no se note.

2. **El campo se rellena una sola vez, cuando llega la sugerencia.** En la rama `invalid` se espera a `onSuggest` y después se aplica `setText(current => current === '' ? (label ?? typed) : current)`. Así el texto erróneo no aparece un instante para ser sustituido después (no hay parpadeo), y se conserva la regla de no pisar lo que el jugador ya está escribiendo. Si `onSuggest` falla, cuenta como `null`.

3. **El chip reutiliza `suggested` con `forText = normalize(label)`.** Como el campo contiene la sugerencia, la comprobación existente `suggested.forText === normalizedText` muestra el chip y lo oculta en cuanto el jugador edita el texto o lo envía (el campo se vacía). Si `label` es `null`, `suggested` queda en `null`.

4. **Con sugerencia, ningún aviso de error.** Se usa `setFeedback(null)`: sin "No está en la lista", sin `aria-invalid`, sin temblor y sin `onFeedback('invalid')`, que suena a error. El chip ya explica lo que pasa. Sin sugerencia, todo igual que hoy.

5. **Señal de cancelación.** `onSuggest` exige un `AbortSignal`. Se crea un `AbortController` por envío y se guarda en un `ref`. Un nuevo envío o el desmontaje cancelan la consulta anterior, de modo que una respuesta tardía no rellena el campo con algo que ya no toca. Basta con comprobar `signal.aborted` antes de aplicar el resultado.

6. **Se borran** el `useEffect` del debounce, `SUGGEST_DEBOUNCE_MS`, `MIN_SUGGEST_LENGTH` (el servidor ya devuelve `null` con menos de 3 caracteres), `handleKeyDown` y el `<span>(Tab)</span>`.

## Risks / Trade-offs

- [Sin el sonido de error, el jugador podría no notar que su respuesta no entró] → El campo cambia a otra palabra y aparece el chip, lo que es más visible que el aviso de error. Si en las pruebas se echa de menos, basta con volver a llamar a `onFeedback('invalid')`.
- [Un lector de pantalla no anuncia que el campo ha cambiado] → El chip está fuera de la región `aria-live`. Se acepta igual que hoy, porque el chip ya se mostraba sin anunciarse. Si hiciera falta, se mueve el texto de la sugerencia a la línea de estado.
- [Unos 100 ms más hasta ver la corrección cuando la respuesta falla] → Aceptable. Si se nota, se aplica la alternativa de la decisión 1.
