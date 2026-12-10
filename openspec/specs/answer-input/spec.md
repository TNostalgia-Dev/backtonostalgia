# answer-input Specification

## Purpose

Define cómo introduce el jugador sus respuestas durante el minuto de cada pregunta: qué se acepta, cómo se compara el texto, qué ayuda de autocompletado recibe y cómo se protege la lista de respuestas válidas.

## Requirements

### Requirement: Respuestas múltiples por pregunta
Durante el periodo de respuesta, el jugador SHALL poder enviar tantas respuestas como quiera; cada respuesta aceptada se añade a su lista para esa pregunta. La lista MUST NOT mostrarse mientras la pregunta está abierta: el jugador solo ve que cada respuesta ha entrado y cuántas lleva.

#### Scenario: Varias respuestas
- **WHEN** el jugador envía "llaves", "móvil" y "cartera" en la pregunta "Cosas que puedes llevar en el bolsillo"
- **THEN** las tres quedan aceptadas, el contador de respuestas muestra 3 y no se ve ninguna lista de respuestas ni su rareza

#### Scenario: Ver las respuestas al cerrar
- **WHEN** se cierra la pregunta con esas tres respuestas aceptadas
- **THEN** el jugador ve "llaves", "móvil" y "cartera" en el revelado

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

### Requirement: Foco tras enviar
Tras enviar una respuesta, el campo de respuesta SHALL tener el foco para que el jugador pueda escribir la siguiente sin volver a tocarlo, tanto si la respuesta se acepta, se repite o no es válida. El sistema MUST NOT impedir que el jugador mueva el foco a otro elemento mientras no envía.

#### Scenario: Enviar con el botón
- **WHEN** el jugador escribe "cartera" y pulsa el botón Enviar
- **THEN** el campo queda vacío y con el foco

#### Scenario: Enviar con Enter
- **WHEN** el jugador escribe "cartera" y pulsa Enter
- **THEN** el campo queda vacío y con el foco

#### Scenario: Tocar la sugerencia
- **WHEN** aparece la sugerencia "Cartera" y el jugador la toca
- **THEN** se envía "Cartera" y el campo queda con el foco

#### Scenario: Respuesta no válida
- **WHEN** el jugador envía "xyz" con el botón Enviar
- **THEN** el campo conserva "xyz" y tiene el foco para corregirlo

#### Scenario: Mover el foco sin enviar
- **WHEN** el campo tiene el foco y el jugador pulsa Tab
- **THEN** el foco pasa al siguiente elemento y no vuelve al campo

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

### Requirement: Longitud máxima de las respuestas
El campo de respuesta MUST NOT admitir más de 100 caracteres. Una respuesta del contenido de más de 100 caracteres MUST hacer fallar la carga del contenido, sin publicar nada.

#### Scenario: Escribir más de 100 caracteres
- **WHEN** el jugador intenta escribir o pegar un texto de más de 100 caracteres en el campo de respuesta
- **THEN** el campo conserva solo los primeros 100 caracteres

#### Scenario: Respuesta del contenido demasiado larga
- **WHEN** un día del contenido tiene una respuesta de 101 caracteres
- **THEN** `pnpm content:check` y `pnpm content:push` fallan indicando el día, la pregunta y la respuesta
