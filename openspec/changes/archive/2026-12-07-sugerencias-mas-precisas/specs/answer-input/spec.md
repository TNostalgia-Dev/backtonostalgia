# Spec Delta

## ADDED Requirements

### Requirement: Umbral de parecido de la sugerencia
Tras normalizar, un texto SHALL considerarse muy parecido a una forma de la lista solo si se cumple una de estas condiciones: (a) su distancia de edición es como mucho 1 si el texto tiene hasta 7 caracteres, o 2 si tiene 8 o más, y empieza por la misma letra que la forma salvo que tenga 7 caracteres o más; (b) tiene al menos 4 caracteres y es el principio de la forma, a la que le faltan de 1 a 3.

#### Scenario: Palabra distinta con otra primera letra
- **WHEN** la lista contiene "Agenda" pero no "Tienda", y el jugador envía "tienda"
- **THEN** no aparece ninguna sugerencia y se muestra "No está en la lista"

#### Scenario: Palabra de 6 letras con dos cambios
- **WHEN** la lista contiene "Teatro" pero no "Tesoro", y el jugador envía "tesoro"
- **THEN** no aparece ninguna sugerencia

#### Scenario: Errata de dos letras en una palabra larga
- **WHEN** la lista contiene "Cortacésped" y el jugador envía "cortacepsd"
- **THEN** el campo pasa a contener "Cortacésped" y aparece "¿Querías decir Cortacésped?"

#### Scenario: Errata en la primera letra de una palabra larga
- **WHEN** la lista contiene "Escalera" y el jugador envía "rscalera"
- **THEN** el campo pasa a contener "Escalera" y aparece "¿Querías decir Escalera?"

#### Scenario: Palabra incompleta
- **WHEN** la lista contiene "Billetera" y el jugador envía "billet"
- **THEN** el campo pasa a contener "Billetera" y aparece "¿Querías decir Billetera?"

## MODIFIED Requirements

### Requirement: Avisos de revisión del contenido
La validación del contenido SHALL avisar, sin fallar, de dos casos dentro de una pregunta: formas casi iguales de respuestas distintas y respuestas en plural terminadas en -ces sin su singular como alias. Dos formas son casi iguales si, tras normalizar, cumplen el umbral de parecido de la sugerencia, con la longitud de la más corta. Cada aviso SHALL indicar el día, la pregunta y las respuestas.

#### Scenario: Respuestas cortas casi iguales
- **WHEN** una pregunta contiene "Pato" y "Plato"
- **THEN** la validación pasa, las dos respuestas siguen siendo válidas y se muestra un aviso con ambas

#### Scenario: Respuestas cortas con otra primera letra
- **WHEN** una pregunta contiene "Gato" y "Pato"
- **THEN** la validación pasa sin aviso para ese par

#### Scenario: Respuestas cortas con distancia 2
- **WHEN** una pregunta contiene "Vaca" y "Oca"
- **THEN** la validación pasa sin aviso para ese par

#### Scenario: Respuestas largas con distancia 2
- **WHEN** una pregunta contiene "Lavadora" y "Lavadero"
- **THEN** la validación pasa y muestra un aviso con las dos respuestas

#### Scenario: Respuestas de 7 caracteres con distancia 2
- **WHEN** una pregunta contiene "Carnero" y "Cordero"
- **THEN** la validación pasa sin aviso para ese par

#### Scenario: Plural en -ces
- **WHEN** una pregunta contiene "Peces" sin el alias "Pez"
- **THEN** la validación pasa y muestra un aviso para revisar si el jugador escribiría antes "pez"

#### Scenario: Plural en -ces con su singular como alias
- **WHEN** una pregunta contiene "Peces" con el alias "Pez"
- **THEN** la validación pasa sin aviso para esa respuesta

#### Scenario: Alias casi igual a otra respuesta
- **WHEN** una pregunta contiene "Motocicleta" con el alias "Moto" y otra respuesta "Mono"
- **THEN** la validación pasa y muestra un aviso con las dos respuestas

#### Scenario: Formas casi iguales de la misma respuesta
- **WHEN** una respuesta tiene la forma principal "Whisky" y el alias "Wiski"
- **THEN** la validación no avisa de ese par
