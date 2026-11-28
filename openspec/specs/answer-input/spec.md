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

### Requirement: Tamaño mínimo de la lista de respuestas
Cada pregunta de un día igual o posterior a la fecha de ampliación SHALL tener al menos 50 respuestas válidas. Las preguntas de días anteriores a esa fecha SHALL conservar el mínimo de 25. Si una pregunta no llega a su mínimo, la carga del contenido MUST fallar y no se publica nada.

#### Scenario: Día ampliado con pocas respuestas
- **WHEN** se carga una pregunta de un día igual o posterior a la fecha de ampliación con 49 respuestas
- **THEN** la carga del contenido falla e indica que la pregunta necesita al menos 50 respuestas

#### Scenario: Día anterior a la ampliación
- **WHEN** se carga una pregunta de un día anterior a la fecha de ampliación con 26 respuestas
- **THEN** la pregunta es válida

### Requirement: Una sola forma singular o plural por respuesta
Dentro de una pregunta, una respuesta MUST NOT aparecer a la vez en singular y en plural. Dos entradas forman pareja cuando, tras normalizarlas, tienen las mismas palabras salvo alguna que en una entrada está en singular y en la otra en plural (añadiendo -s o -es, o cambiando la -z final por -ces). Si hay alguna pareja, la carga del contenido MUST fallar.

#### Scenario: Pareja de una palabra
- **WHEN** una pregunta contiene "Moneda" y "Monedas"
- **THEN** la carga del contenido falla e indica las dos entradas

#### Scenario: Pareja de varias palabras
- **WHEN** una pregunta contiene "Gafa de sol" y "Gafas de sol"
- **THEN** la carga del contenido falla e indica las dos entradas

#### Scenario: Plural en -ces
- **WHEN** una pregunta contiene "Lápiz" y "Lápices"
- **THEN** la carga del contenido falla e indica las dos entradas

#### Scenario: Palabras distintas parecidas
- **WHEN** una pregunta contiene "Gato" y "Pato"
- **THEN** no forman pareja y la carga no falla por este motivo

### Requirement: Avisos de revisión del contenido
La validación del contenido SHALL avisar, sin fallar, de dos casos dentro de una pregunta: pares de respuestas casi iguales y respuestas en plural terminadas en -ces. Dos respuestas son casi iguales cuando, tras normalizar, su distancia de edición es 1 si la más corta tiene hasta 5 caracteres, o 1 o 2 si tiene más (el mismo umbral que la sugerencia de autocompletado). Cada aviso SHALL indicar el día, la pregunta y las respuestas afectadas. Un aviso no invalida ninguna de las dos respuestas.

#### Scenario: Respuestas cortas casi iguales
- **WHEN** una pregunta contiene "Gato" y "Pato"
- **THEN** la validación pasa, las dos respuestas siguen siendo válidas y se muestra un aviso con ambas

#### Scenario: Respuestas cortas con distancia 2
- **WHEN** una pregunta contiene "Vaca" y "Oca"
- **THEN** la validación pasa sin aviso para ese par

#### Scenario: Respuestas largas con distancia 2
- **WHEN** una pregunta contiene "Carnero" y "Cordero"
- **THEN** la validación pasa y muestra un aviso con las dos respuestas

#### Scenario: Plural en -ces
- **WHEN** una pregunta contiene "Peces"
- **THEN** la validación pasa y muestra un aviso para revisar si el jugador escribiría antes "pez"
