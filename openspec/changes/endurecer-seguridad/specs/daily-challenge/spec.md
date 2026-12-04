# Spec Delta

## MODIFIED Requirements

### Requirement: Acción de la portada según el estado del día
La portada SHALL mostrar una única acción principal que corresponda al estado del reto de hoy para el jugador: "Jugar" si no lo ha empezado, "Seguir jugando" si tiene la partida a medias y "Ver tus resultados" si ya lo ha completado. Si hoy no hay reto, SHALL mostrar cuándo empieza el siguiente, sin acción para jugar. Sin identidad guardada en el navegador, SHALL mostrar "Jugar" sin consultar el estado del día.

#### Scenario: Reto sin empezar
- **WHEN** un jugador que aún no ha empezado el reto de hoy abre la portada
- **THEN** ve el botón "Jugar", y al pulsarlo empieza la fase de lectura de la pregunta 1

#### Scenario: Partida a medias
- **WHEN** un jugador con una pregunta en curso, o con una pregunta revelada y otras por jugar, abre la portada
- **THEN** ve el botón "Seguir jugando", y al pulsarlo continúa la partida en el punto correspondiente

#### Scenario: Reto completado
- **WHEN** un jugador que ya completó el reto de hoy abre la portada
- **THEN** ve el botón "Ver tus resultados", que lleva a sus resultados de hoy, y no ve el botón "Jugar"

#### Scenario: Sin reto hoy
- **WHEN** un jugador abre la portada un día sin reto
- **THEN** ve el aviso de que hoy no hay reto con la fecha y hora en que empieza el siguiente, y no ve ningún botón para jugar

#### Scenario: Primera visita
- **WHEN** una persona sin identidad guardada abre la portada
- **THEN** ve el botón "Jugar" sin esperar ninguna consulta al servidor, y al pulsarlo se crea su identidad y empieza la fase de lectura de la pregunta 1

#### Scenario: Primera visita un día sin reto
- **WHEN** una persona sin identidad guardada pulsa "Jugar" un día sin reto
- **THEN** se crea su identidad, vuelve a la portada y ve el aviso de que hoy no hay reto con la fecha y hora en que empieza el siguiente

### Requirement: Carga y error en la portada
Mientras la portada consulta el estado del día, SHALL mostrar un skeleton en lugar de la acción principal. Si la consulta o la sesión fallan, SHALL mostrar el error y un botón "Reintentar" que repite la consulta. La portada MUST NOT mostrar una acción principal hasta conocer el estado del día, salvo "Jugar" para quien no tiene identidad guardada.

#### Scenario: Consulta en curso
- **WHEN** un jugador abre la portada y el estado del día aún no ha llegado
- **THEN** ve las reglas del reto y un skeleton en el lugar de la acción, sin ningún botón "Jugar"

#### Scenario: Fallo de conexión
- **WHEN** la consulta del estado del día falla al abrir la portada
- **THEN** el jugador ve el mensaje de error y "Reintentar", y al pulsarlo y responder el servidor ve la acción que corresponde
