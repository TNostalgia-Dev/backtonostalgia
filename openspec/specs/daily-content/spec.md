# daily-content Specification

## Purpose

Define las reglas editoriales del contenido diario: qué tipos de pregunta se juegan cada día, de qué temas pueden tratar, cómo se completan sus listas y cómo se reparte la rareza de sus respuestas.

## Requirements

### Requirement: Patrón de tipos de cada día
Desde el 5 de diciembre de 2026, las 3 preguntas de cada día SHALL seguir este orden de tipos: la primera, `categoria` (una clase concreta de cosas, como "Mascotas"); la segunda, `cerrada` (un conjunto objetivo y acotado, como "Provincias de España"); y la tercera, `propiedad` (cosas con una propiedad que se comprueba con un sí o un no, o que hay en un lugar concreto, como "Cosas que tienen cremallera").

#### Scenario: Día con el patrón
- **WHEN** se revisa el contenido de un día del 5 de diciembre de 2026 o posterior
- **THEN** su primera pregunta es de tipo `categoria`, la segunda `cerrada` y la tercera `propiedad`

#### Scenario: Día con el orden cambiado
- **WHEN** un día del 5 de diciembre de 2026 o posterior tiene la pregunta `cerrada` en primer lugar
- **THEN** la validación del contenido falla e indica el orden esperado

### Requirement: Preguntas de propiedad comprobables
El enunciado de una pregunta `propiedad` SHALL referirse a una propiedad concreta que se comprueba con un sí o un no ("tienen enchufe", "son de mimbre") o a un lugar concreto ("hay en un aeropuerto"). MUST NOT referirse a acciones o cualidades que casi cualquier cosa cumple, como "se pueden regalar", "se pueden compartir" o "se pueden aprender".

#### Scenario: Propiedad comprobable
- **WHEN** se propone "Cosas que tienen enchufe"
- **THEN** es un enunciado válido para una pregunta `propiedad`

#### Scenario: Propiedad demasiado abierta
- **WHEN** se propone "Cosas que se pueden regalar"
- **THEN** se descarta porque casi cualquier cosa la cumple

### Requirement: Temática sin referencias al pasado
Desde el 5 de diciembre de 2026, ningún enunciado SHALL preguntar por el pasado ni apelar a la nostalgia: ni décadas concretas ("de los 80"), ni la infancia o el colegio del jugador ("de pequeño", "en el instituto"), ni costumbres en pasado ("se hacían", "pedías"), ni objetos o lugares definidos por ser de otra época ("cintas de casete", "videoclub", "recreativos").

#### Scenario: Enunciado en pasado
- **WHEN** se propone "Cosas que pedías en la carta a los Reyes Magos"
- **THEN** se descarta por referirse al pasado del jugador

#### Scenario: Enunciado nostálgico sin verbo en pasado
- **WHEN** se propone "Golosinas de quiosco" o "Cosas de los recreativos"
- **THEN** se descarta por apelar a la nostalgia

### Requirement: Preguntas objetivas completas y con fuente
Una pregunta `categoria` o `cerrada` SHALL incluir todas las respuestas que cumplen el enunciado, con su nombre habitual en español y los alias necesarios. Su enunciado SHALL acotar el conjunto cuando sea ambiguo, y la lista SHALL basarse en una fuente identificable, como INE, IUPAC, IAU, ONU, FCI o ISO 4217.

#### Scenario: Conjunto completo
- **WHEN** se publica "Provincias de España"
- **THEN** la lista contiene las 50 provincias, con alias para sus nombres oficiales en otras lenguas, como "Girona" para "Gerona" u "Ourense" para "Orense"

#### Scenario: Enunciado ambiguo
- **WHEN** se propone "Ciudades de España", sin criterio para decidir qué localidad cuenta
- **THEN** el enunciado se acota, por ejemplo "Ciudades de España de más de 50.000 habitantes", y la lista sigue la fuente que lo define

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

### Requirement: Enunciados originales
Desde el 5 de diciembre de 2026, ningún enunciado SHALL copiar el de una pregunta de One in a Moon ni repetir el de un día ya jugado de Back to Nostalgia. Coincidir con One in a Moon en una categoría muy genérica de una sola palabra no cuenta como copia.

#### Scenario: Enunciado ya usado por One in a Moon
- **WHEN** se propone "Cosas que tienen alas" y One in a Moon ya tiene "Di algo que tenga alas"
- **THEN** se descarta y se busca otro enunciado

#### Scenario: Enunciado ya jugado
- **WHEN** se propone "Frutas", que ya se jugó el 28 de noviembre de 2026
- **THEN** se descarta

### Requirement: Respuestas obvias en las preguntas abiertas
Desde el 8 de diciembre de 2026, una pregunta `categoria` o `propiedad` SHALL incluir lo que un jugador cualquiera escribiría primero: las palabras generales que encajan en el enunciado (personas, trabajadores, tiendas, comida, seguridad…), las cosas más obvias y, como alias, sus formas coloquiales y cortas (tele, bici, frigo).

#### Scenario: Palabras generales en una pregunta de lugar
- **WHEN** se publica "Cosas que hay en un aeropuerto"
- **THEN** la lista acepta "Personas" (o "Gente"), "Trabajadores" (o "Empleados" o "Personal"), "Tiendas", "Seguridad" y "Comida", además de las cosas concretas como "Tienda de ropa" o "Control de seguridad"

#### Scenario: Lo obvio de una categoría
- **WHEN** se publica "Mascotas"
- **THEN** la lista acepta "Perro", "Gato" y "Pez", y no solo variantes concretas como "Pastor alemán"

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
- **WHEN** se valida "Cosas que hay en un observatorio" sin ninguna forma de "personas" ni de "trabajadores"
- **THEN** la validación muestra un aviso por cada palabra general que falta, indicando la pregunta, y el día se puede cargar igualmente

#### Scenario: Palabra general como alias
- **WHEN** "Cosas que hay en un hotel" contiene "Huéspedes" con el alias "Gente"
- **THEN** la palabra general "personas" cuenta como presente y no hay aviso por ella

#### Scenario: Pregunta que no es de lugar
- **WHEN** se valida "Cosas que tienen enchufe"
- **THEN** no se muestra ningún aviso de palabras generales

### Requirement: Rareza de lo que se escribe primero
Una respuesta a la que se llega por algo que un jugador cualquiera escribiría primero, sea su forma principal o un alias, MUST NOT tener rareza "Vintage" ni ser la Reliquia. Si un alias es una palabra común, la rareza de su respuesta SHALL decidirse por esa forma común y no por la forma principal. Cada pregunta SHALL seguir teniendo exactamente una Reliquia.

#### Scenario: Personaje muy conocido
- **WHEN** "Capitán Garfio" es una respuesta de "Piratas de ficción"
- **THEN** su rareza es "Lo de siempre", "De ayer" o "Retro", y la Reliquia de la pregunta es otra respuesta

#### Scenario: Alias común de una respuesta rara
- **WHEN** "Cesta de la compra" tiene el alias "Cesta" en "Cosas que son de mimbre"
- **THEN** su rareza no es "Vintage", o "Cesta" deja de ser alias de esa respuesta

#### Scenario: Reliquia con un alias común
- **WHEN** la Reliquia de "Cosas que hay en un camping" es "Pulsera de acceso" y "Pulsera" sería uno de sus alias
- **THEN** "Pulsera" no es alias de la Reliquia: o se declara en otra respuesta que no es la Reliquia, o se elige otra Reliquia

#### Scenario: Respuesta rebuscada que sigue siendo rara
- **WHEN** "Numbat" es una respuesta válida de "Marsupiales" que pocos escribirían
- **THEN** puede seguir siendo "Vintage"
