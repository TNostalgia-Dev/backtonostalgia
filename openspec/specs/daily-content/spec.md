# daily-content Specification

## Purpose

Define las reglas editoriales del contenido diario: qué tipos de pregunta se juegan cada día, de qué temas pueden tratar, cómo se completan sus listas y cómo se reparte la rareza de sus respuestas.

## Requirements

### Requirement: Patrón de tipos de cada día
Desde el 5 de diciembre de 2026, las 3 preguntas de cada día SHALL seguir este orden de tipos: la primera, `categoria` (una clase concreta de cosas, como "Postres"); la segunda, `cerrada` (un conjunto objetivo y acotado, como "Provincias de España"); y la tercera, `propiedad` (cosas con una propiedad que se comprueba con un sí o un no, o que hay en un lugar concreto, como "Cosas que tienen cremallera").

#### Scenario: Día con el patrón
- **WHEN** se revisa el contenido de un día del 5 de diciembre de 2026 o posterior
- **THEN** su primera pregunta es de tipo `categoria`, la segunda `cerrada` y la tercera `propiedad`

#### Scenario: Día con el orden cambiado
- **WHEN** un día del 5 de diciembre de 2026 o posterior tiene la pregunta `cerrada` en primer lugar
- **THEN** la validación del contenido falla e indica el orden esperado

### Requirement: Preguntas de propiedad comprobables
El enunciado de una pregunta `propiedad` SHALL referirse a una propiedad concreta que se comprueba con un sí o un no ("tienen motor", "son de cristal") o a un lugar concreto ("hay en un aeropuerto"). MUST NOT referirse a acciones o cualidades que casi cualquier cosa cumple, como "se pueden regalar", "se pueden compartir" o "se pueden aprender".

#### Scenario: Propiedad comprobable
- **WHEN** se propone "Cosas que tienen motor"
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
La rareza de cada respuesta SHALL asignarse al crear el contenido según lo habitual que se estima que es: las más obvias, "Lo de siempre"; las menos conocidas, "Vintage". En una pregunta `propiedad`, la orientación es de 9 a 12 respuestas "Lo de siempre", de 20 a 40 "De ayer", de 100 a 300 "Retro" y el resto "Vintage". La Reliquia SHALL ser una respuesta poco habitual pero que se pueda dar, elegida por su gracia.

#### Scenario: Respuesta muy obvia
- **WHEN** "Chaqueta" es una de las respuestas más evidentes de "Cosas que tienen cremallera"
- **THEN** su rareza es "Lo de siempre"

#### Scenario: Respuesta rebuscada
- **WHEN** "Saco de vivac" es una respuesta válida pero poco habitual de "Cosas que tienen cremallera"
- **THEN** su rareza es "Retro" o "Vintage", nunca "Lo de siempre"

### Requirement: Enunciados originales
Desde el 5 de diciembre de 2026, ningún enunciado SHALL copiar el de una pregunta de One in a Moon ni repetir el de un día ya jugado de Back to Nostalgia. Coincidir con One in a Moon en una categoría muy genérica de una sola palabra no cuenta como copia.

#### Scenario: Enunciado ya usado por One in a Moon
- **WHEN** se propone "Cosas que tienen cola", equivalente a su "Di algo que tenga cola"
- **THEN** se descarta y se busca otro enunciado

#### Scenario: Enunciado ya jugado
- **WHEN** se propone "Frutas", que ya se jugó el 28 de noviembre de 2026
- **THEN** se descarta
