# Spec Delta

## ADDED Requirements

### Requirement: Respuestas obvias en las preguntas abiertas
Desde el 8 de diciembre de 2026, una pregunta `categoria` o `propiedad` SHALL incluir lo que un jugador cualquiera escribiría primero: las palabras generales que encajan en el enunciado (personas, trabajadores, tiendas, comida, seguridad…), las cosas más obvias y, como alias, sus formas coloquiales y cortas (tele, bici, frigo).

#### Scenario: Palabras generales en una pregunta de lugar
- **WHEN** se publica "Cosas que hay en un aeropuerto"
- **THEN** la lista acepta "Personas" (o "Gente"), "Trabajadores" (o "Empleados" o "Personal"), "Tiendas", "Seguridad" y "Comida", además de las cosas concretas como "Tienda de ropa" o "Control de seguridad"

#### Scenario: Lo obvio de una categoría
- **WHEN** se publica "Postres"
- **THEN** la lista acepta "Tarta", "Galletas" y "Pastel", y no solo variantes concretas como "Tarta de queso"

#### Scenario: Forma coloquial
- **WHEN** la lista contiene "Televisión" y el jugador escribe "tele"
- **THEN** "Tele" está declarada como alias de "Televisión" y se acepta como "Televisión"

### Requirement: Singular y plural de cada respuesta
Desde el 8 de diciembre de 2026, en una pregunta `categoria` o `propiedad`, cada respuesta SHALL aceptarse en singular y en plural: una de las dos formas es la principal y la otra, un alias. La excepción es la forma que coincide con la de otra respuesta de la misma pregunta.

#### Scenario: Plural de una flor
- **WHEN** la lista de "Flores" contiene "Rosa" y el jugador envía "rosas"
- **THEN** "Rosas" está declarada como alias de "Rosa" y se acepta como "Rosa"

#### Scenario: Singular de una respuesta en plural
- **WHEN** la lista de "Cosas que hay en un estadio de fútbol" contiene "Gradas" y el jugador envía "grada"
- **THEN** "Grada" está declarada como alias de "Gradas" y se acepta como "Gradas"

#### Scenario: Plural que es otra respuesta
- **WHEN** el plural de una respuesta coincide con la forma de otra respuesta de la misma pregunta
- **THEN** ese plural no se declara como alias y la validación del contenido no falla

### Requirement: Aviso de palabras generales en preguntas de lugar
Al validar el contenido de un día del 8 de diciembre de 2026 o posterior, el sistema SHALL avisar, sin impedir la carga, de cada pregunta `propiedad` que empiece por "Cosas que hay en" y no acepte, por ninguna de sus formas, alguna de estas palabras generales: personas, trabajadores, tienda, comida, bebida, seguridad, baño y luz.

#### Scenario: Pregunta de lugar sin palabras generales
- **WHEN** se valida "Cosas que hay en un tren" sin ninguna forma de "personas" ni de "trabajadores"
- **THEN** la validación muestra un aviso por cada palabra general que falta, indicando la pregunta, y el día se puede cargar igualmente

#### Scenario: Palabra general como alias
- **WHEN** "Cosas que hay en un centro comercial" contiene "Clientes" con el alias "Gente"
- **THEN** la palabra general "personas" cuenta como presente y no hay aviso por ella

#### Scenario: Pregunta que no es de lugar
- **WHEN** se valida "Cosas que tienen motor"
- **THEN** no se muestra ningún aviso de palabras generales

## MODIFIED Requirements

### Requirement: Rareza por popularidad estimada
La rareza de cada respuesta SHALL asignarse al crear el contenido según lo habitual que se estima que es: las más obvias, "Lo de siempre"; las menos conocidas, "Vintage". En una pregunta `propiedad`, la orientación es de 9 a 20 respuestas "Lo de siempre", de 20 a 50 "De ayer", de 100 a 300 "Retro" y el resto "Vintage". La Reliquia SHALL ser una respuesta poco habitual pero que se pueda dar, elegida por su gracia.

#### Scenario: Respuesta muy obvia
- **WHEN** "Chaqueta" es una de las respuestas más evidentes de "Cosas que tienen cremallera"
- **THEN** su rareza es "Lo de siempre"

#### Scenario: Respuesta rebuscada
- **WHEN** "Saco de vivac" es una respuesta válida pero poco habitual de "Cosas que tienen cremallera"
- **THEN** su rareza es "Retro" o "Vintage", nunca "Lo de siempre"

#### Scenario: Palabra general
- **WHEN** "Seguridad" o "Vigilante" son respuestas de "Cosas que hay en un aeropuerto"
- **THEN** su rareza es "Lo de siempre" o "De ayer", nunca "Retro" ni "Vintage"
