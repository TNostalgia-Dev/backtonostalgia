# answer-input Specification

## Purpose

Define cómo introduce el jugador sus respuestas durante el minuto de cada pregunta: qué se acepta, cómo se compara el texto, qué ayuda de autocompletado recibe y cómo se protege la lista de respuestas válidas.

## Requirements

### Requirement: Respuestas múltiples por pregunta
Durante el periodo de respuesta, el jugador SHALL poder enviar tantas respuestas como quiera; cada respuesta aceptada se añade a su lista para esa pregunta.

#### Scenario: Varias respuestas
- **WHEN** el jugador envía "llaves", "móvil" y "cartera" en la pregunta "Cosas que puedes llevar en el bolsillo"
- **THEN** las tres quedan aceptadas y visibles en su lista, sin indicar su rareza

### Requirement: Solo respuestas de la lista cerrada
El sistema SHALL aceptar únicamente respuestas que coincidan con una entrada de la lista de respuestas válidas de la pregunta. Una respuesta que no coincide MUST NOT registrarse ni penalizar.

#### Scenario: Respuesta no válida
- **WHEN** el jugador envía "nevera" en "Cosas que puedes llevar en el bolsillo"
- **THEN** el sistema la rechaza con un aviso visual breve, no la añade a su lista, no resta puntos y mantiene el texto editable

### Requirement: Normalización de mayúsculas y tildes
La comparación con la lista SHALL ignorar mayúsculas, minúsculas, tildes y diéresis, y los espacios al inicio, al final y repetidos. No SHALL aplicarse otra normalización (plurales, sinónimos).

#### Scenario: Variantes de escritura
- **WHEN** la lista contiene "Móvil" y el jugador escribe "  MOVIL "
- **THEN** la respuesta se acepta como "Móvil"

#### Scenario: Plural no listado
- **WHEN** la lista contiene "Llave" pero no "Llaves" y el jugador escribe "llaves"
- **THEN** la respuesta no coincide exactamente y se aplica la sugerencia de autocompletado

### Requirement: Sinónimos como respuestas independientes
Cada entrada de la lista SHALL ser una respuesta independiente aunque sea sinónimo de otra; enviar dos sinónimos que son palabras distintas SHALL contar como dos respuestas.

#### Scenario: Dos sinónimos
- **WHEN** la lista contiene "Móvil" y "Teléfono" y el jugador envía ambos
- **THEN** ambos se aceptan y puntúan por separado

### Requirement: Rechazo de respuestas repetidas
Una respuesta que el jugador ya ha dado en la misma pregunta SHALL rechazarse sin penalización, indicando que ya está en su lista.

#### Scenario: Repetir respuesta
- **WHEN** el jugador ya envió "Móvil" y escribe "movil"
- **THEN** el sistema indica "Ya la tienes" y no la añade de nuevo

### Requirement: Sugerencia de autocompletado
Mientras el jugador escribe (a partir de 3 caracteres), si el texto no coincide con ninguna respuesta pero es muy parecido a una de la lista que aún no ha dado, el sistema SHALL mostrar esa respuesta como sugerencia. El jugador SHALL poder aceptarla con un toque o con la tecla Tab y enviarla.

#### Scenario: Errata
- **WHEN** el jugador escribe "carteta" y la lista contiene "Cartera"
- **THEN** aparece la sugerencia "Cartera", y al aceptarla se envía "Cartera"

#### Scenario: Texto muy diferente
- **WHEN** el jugador escribe "xyz"
- **THEN** no aparece ninguna sugerencia

#### Scenario: Sugerencia ya dada
- **WHEN** el texto se parece a una respuesta que el jugador ya tiene en su lista
- **THEN** no se sugiere esa respuesta

### Requirement: Secreto de la lista de respuestas
El cliente MUST NOT recibir la lista completa de respuestas válidas ni la rareza de ninguna respuesta antes del cierre de la pregunta. Las sugerencias SHALL devolver como máximo una respuesta por consulta y nunca su rareza.

#### Scenario: Inspección del tráfico
- **WHEN** un jugador inspecciona las respuestas de red durante una pregunta abierta
- **THEN** solo encuentra el enunciado, sus propias respuestas aceptadas y, como mucho, una sugerencia por consulta, sin rarezas
