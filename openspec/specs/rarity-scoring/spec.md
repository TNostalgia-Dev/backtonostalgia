# rarity-scoring Specification

## Purpose

Define los niveles de rareza de las respuestas, cuántos puntos vale cada uno, cuándo se revelan al jugador y cómo se calcula su puntuación diaria.

## Requirements

### Requirement: Niveles de rareza
Cada respuesta válida SHALL tener exactamente uno de estos niveles, con estos puntos: "Lo de siempre" (1), "De ayer" (2), "Retro" (3), "Vintage" (5) y "Reliquia" (10).

#### Scenario: Puntos por nivel
- **WHEN** el jugador acierta una respuesta de nivel "Vintage"
- **THEN** esa respuesta le suma 5 puntos

### Requirement: Rareza fija
La rareza de cada respuesta SHALL fijarse en el contenido de la pregunta y MUST NOT cambiar en función de cuántos jugadores la den. Los puntos obtenidos SHALL ser definitivos.

#### Scenario: Respuesta muy repetida
- **WHEN** una respuesta "Reliquia" la da el 80 % de los jugadores del día
- **THEN** sigue valiendo 10 puntos para todos ellos

### Requirement: Una única Reliquia por pregunta
Cada pregunta SHALL tener exactamente una respuesta de nivel "Reliquia".

#### Scenario: Validación del contenido
- **WHEN** se carga una pregunta con cero o con más de una respuesta "Reliquia"
- **THEN** la carga del contenido falla y la pregunta no se publica

### Requirement: Rareza oculta hasta el cierre
Durante el periodo de respuesta, el sistema MUST NOT mostrar la rareza ni los puntos de las respuestas aceptadas.

#### Scenario: Pregunta en curso
- **WHEN** el jugador tiene respuestas aceptadas y la pregunta sigue abierta
- **THEN** solo ve cuántas respuestas lleva, sin su rareza ni sus puntos

### Requirement: Revelado al cerrar la pregunta
Al cerrar una pregunta, el sistema SHALL revelar el nivel y los puntos de cada respuesta del jugador, el total de la pregunta y cuál era la Reliquia de esa pregunta.

#### Scenario: Revelado con Reliquia encontrada
- **WHEN** se cierra la pregunta y el jugador había dado la Reliquia
- **THEN** la Reliquia aparece destacada entre sus respuestas

#### Scenario: Revelado sin Reliquia
- **WHEN** se cierra la pregunta y el jugador no había dado la Reliquia
- **THEN** se le muestra cuál era

### Requirement: Puntuación diaria
La puntuación del día SHALL ser la suma de los puntos de todas las respuestas aceptadas en las 3 preguntas, calculada por el servidor.

#### Scenario: Suma del día
- **WHEN** el jugador obtiene 14, 9 y 22 puntos en las tres preguntas
- **THEN** su puntuación del día es 45
