# Spec Delta

## MODIFIED Requirements

### Requirement: Solo respuestas de la lista cerrada
El sistema SHALL aceptar únicamente respuestas que coincidan con una entrada de la lista de respuestas válidas de la pregunta, por su forma principal o por uno de sus alias. Una respuesta aceptada por un alias SHALL registrarse y mostrarse con su forma principal y puntuar una sola vez, igual que si se hubiera enviado la forma principal. Una respuesta que no coincide MUST NOT registrarse ni penalizar.

#### Scenario: Respuesta no válida
- **WHEN** el jugador envía "nevera" en "Cosas que puedes llevar en el bolsillo" y no hay ninguna respuesta parecida en la lista
- **THEN** el sistema la rechaza con un aviso visual breve, no la añade a su lista, no resta puntos y mantiene el texto editable

#### Scenario: Alias aceptado a la primera
- **WHEN** la lista contiene "Pasajero" con el alias "Viajeros" y el jugador envía "viajeros"
- **THEN** la respuesta se acepta al primer envío, el sistema muestra "¡Dentro! Pasajero", "Pasajero" aparece en su lista y no se muestra ninguna sugerencia

#### Scenario: Alias y forma principal puntúan una vez
- **WHEN** el jugador envía "viajeros", que se acepta como "Pasajero", y después envía "pasajero"
- **THEN** el sistema indica "Ya la tienes" y "Pasajero" puntúa una sola vez al cerrar la pregunta

### Requirement: Normalización de mayúsculas y tildes
La comparación con la lista SHALL ignorar mayúsculas, minúsculas, tildes y diéresis, y los espacios al inicio, al final y repetidos. No SHALL aplicarse otra normalización (plurales, sinónimos): esas variantes solo se reconocen cuando el contenido las declara como alias.

#### Scenario: Variantes de escritura
- **WHEN** la lista contiene "Móvil" y el jugador escribe "  MOVIL "
- **THEN** la respuesta se acepta como "Móvil"

#### Scenario: Plural no listado
- **WHEN** la lista contiene "Llave" pero no "Llaves", ni como respuesta ni como alias, y el jugador envía "llaves"
- **THEN** la respuesta no coincide exactamente, no se registra, y el campo pasa a contener "Llave" con la sugerencia de autocompletado

#### Scenario: Plural declarado como alias
- **WHEN** la lista contiene "Llave" con el alias "Llaves" y el jugador envía "llaves"
- **THEN** la respuesta se acepta al primer envío como "Llave"

### Requirement: Sugerencia de autocompletado
Al enviar una respuesta que no coincide con ninguna forma principal ni con ningún alias de la lista, si el texto (a partir de 3 caracteres) se parece mucho a una forma de una respuesta que el jugador aún no ha dado, el sistema SHALL sustituir el texto del campo por la forma principal de esa respuesta y mostrarla como sugerencia, sin aviso de error. El jugador SHALL poder enviarla con el botón de enviar o tocándola. El sistema MUST NOT pedir sugerencias mientras el jugador escribe.

#### Scenario: Errata
- **WHEN** el jugador envía "carteta" y la lista contiene "Cartera"
- **THEN** el campo pasa a contener "Cartera", aparece la sugerencia "¿Querías decir Cartera?" y no se muestra "No está en la lista"; al pulsar enviar se acepta "Cartera"

#### Scenario: Tocar la sugerencia
- **WHEN** aparece la sugerencia "Cartera" y el jugador la toca
- **THEN** se envía "Cartera" y queda aceptada

#### Scenario: Mientras escribe
- **WHEN** el jugador escribe "carteta" y no la envía
- **THEN** no se consulta ninguna sugerencia ni aparece ninguna

#### Scenario: Texto muy diferente
- **WHEN** el jugador envía "xyz"
- **THEN** no aparece ninguna sugerencia, se muestra "No está en la lista" y el campo conserva "xyz"

#### Scenario: Sugerencia ya dada
- **WHEN** el texto enviado se parece a una respuesta que el jugador ya tiene en su lista
- **THEN** no se sugiere esa respuesta

#### Scenario: Ya escribe otra respuesta
- **WHEN** el jugador envía "carteta" y, antes de recibir la sugerencia, empieza a escribir "lla"
- **THEN** el campo conserva "lla" y no se muestra la sugerencia

#### Scenario: Respuesta aceptada o repetida
- **WHEN** el jugador envía una respuesta que se acepta o que ya tenía, por su forma principal o por un alias
- **THEN** no se consulta ninguna sugerencia

#### Scenario: Tab con sugerencia visible
- **WHEN** se muestra la sugerencia y el jugador pulsa Tab
- **THEN** el foco pasa al siguiente elemento y no se envía nada

#### Scenario: Errata en un alias
- **WHEN** la lista contiene "Nevera" con el alias "Frigorífico" y el jugador envía "frigorifco"
- **THEN** el campo pasa a contener "Nevera" y aparece "¿Querías decir Nevera?"

### Requirement: Secreto de la lista de respuestas
El cliente MUST NOT recibir la lista completa de respuestas válidas, ni sus alias, ni la rareza de ninguna respuesta antes del cierre de la pregunta. Las sugerencias SHALL devolver como máximo una respuesta por consulta, siempre por su forma principal y nunca con su rareza ni sus alias. Una respuesta aceptada por un alias SHALL devolverse por su forma principal.

#### Scenario: Inspección del tráfico
- **WHEN** un jugador inspecciona las respuestas de red durante una pregunta abierta
- **THEN** solo encuentra el enunciado, sus propias respuestas aceptadas y, como mucho, una sugerencia por consulta, sin rarezas ni alias

#### Scenario: Sugerencia a partir de un alias
- **WHEN** el jugador envía "frgo", una errata del alias "frigo" de la respuesta "Nevera"
- **THEN** la sugerencia que recibe es "Nevera" y ninguna respuesta de red contiene alias de "Nevera"

#### Scenario: Alias aceptado sin revelar otros alias
- **WHEN** el jugador envía el alias "frigo" de la respuesta "Nevera"
- **THEN** la respuesta de red indica que se ha aceptado "Nevera" y ninguna respuesta de red contiene otros alias de "Nevera"
