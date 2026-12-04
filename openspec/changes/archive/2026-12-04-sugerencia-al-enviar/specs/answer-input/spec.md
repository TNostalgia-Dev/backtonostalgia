## MODIFIED Requirements

### Requirement: Solo respuestas de la lista cerrada
El sistema SHALL aceptar únicamente respuestas que coincidan con una entrada de la lista de respuestas válidas de la pregunta. Una respuesta que no coincide MUST NOT registrarse ni penalizar.

#### Scenario: Respuesta no válida
- **WHEN** el jugador envía "nevera" en "Cosas que puedes llevar en el bolsillo" y no hay ninguna respuesta parecida en la lista
- **THEN** el sistema la rechaza con un aviso visual breve, no la añade a su lista, no resta puntos y mantiene el texto editable

### Requirement: Normalización de mayúsculas y tildes
La comparación con la lista SHALL ignorar mayúsculas, minúsculas, tildes y diéresis, y los espacios al inicio, al final y repetidos. No SHALL aplicarse otra normalización (plurales, sinónimos).

#### Scenario: Variantes de escritura
- **WHEN** la lista contiene "Móvil" y el jugador escribe "  MOVIL "
- **THEN** la respuesta se acepta como "Móvil"

#### Scenario: Plural no listado
- **WHEN** la lista contiene "Llave" pero no "Llaves" y el jugador envía "llaves"
- **THEN** la respuesta no coincide exactamente, no se registra, y el campo pasa a contener "Llave" con la sugerencia de autocompletado

### Requirement: Sugerencia de autocompletado
Al enviar una respuesta que no coincide con ninguna de la lista, si el texto (a partir de 3 caracteres) es muy parecido a una respuesta que el jugador aún no ha dado, el sistema SHALL sustituir el texto del campo por esa respuesta y mostrarla como sugerencia, sin aviso de error. El jugador SHALL poder enviarla con el botón de enviar o tocando la sugerencia. El sistema MUST NOT pedir sugerencias mientras el jugador escribe.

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
- **WHEN** el jugador envía una respuesta que se acepta o que ya tenía
- **THEN** no se consulta ninguna sugerencia

#### Scenario: Tab con sugerencia visible
- **WHEN** se muestra la sugerencia y el jugador pulsa Tab
- **THEN** el foco pasa al siguiente elemento y no se envía nada
