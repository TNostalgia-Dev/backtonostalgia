## MODIFIED Requirements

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

### Requirement: Enunciados originales
Desde el 5 de diciembre de 2026, ningún enunciado SHALL copiar el de una pregunta de One in a Moon ni repetir el de un día ya jugado de Back to Nostalgia. Coincidir con One in a Moon en una categoría muy genérica de una sola palabra no cuenta como copia.

#### Scenario: Enunciado ya usado por One in a Moon
- **WHEN** se propone "Cosas que tienen alas" y One in a Moon ya tiene "Di algo que tenga alas"
- **THEN** se descarta y se busca otro enunciado

#### Scenario: Enunciado ya jugado
- **WHEN** se propone "Frutas", que ya se jugó el 28 de noviembre de 2026
- **THEN** se descarta
