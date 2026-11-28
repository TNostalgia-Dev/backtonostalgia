# Spec Delta

## ADDED Requirements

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
