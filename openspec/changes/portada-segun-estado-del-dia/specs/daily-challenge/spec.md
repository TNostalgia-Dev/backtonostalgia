# Spec Delta

## ADDED Requirements

### Requirement: Acción de la portada según el estado del día
La portada SHALL mostrar una única acción principal que corresponda al estado del reto de hoy para el jugador: "Jugar" si no lo ha empezado, "Seguir jugando" si tiene la partida a medias y "Ver tus resultados" si ya lo ha completado. Si hoy no hay reto, SHALL mostrar cuándo empieza el siguiente, sin acción para jugar.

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

### Requirement: Carga y error en la portada
Mientras la portada consulta el estado del día, SHALL mostrar un skeleton en lugar de la acción principal. Si la consulta o la sesión fallan, SHALL mostrar el error y un botón "Reintentar" que repite la consulta. La portada MUST NOT mostrar una acción principal hasta conocer el estado del día.

#### Scenario: Consulta en curso
- **WHEN** un jugador abre la portada y el estado del día aún no ha llegado
- **THEN** ve las reglas del reto y un skeleton en el lugar de la acción, sin ningún botón "Jugar"

#### Scenario: Fallo de conexión
- **WHEN** la consulta del estado del día falla al abrir la portada
- **THEN** el jugador ve el mensaje de error y "Reintentar", y al pulsarlo y responder el servidor ve la acción que corresponde

### Requirement: La pantalla de juego solo muestra la partida
La pantalla de juego SHALL mostrar solo la partida en curso y sus errores. Si el jugador llega a ella con el reto de hoy completado o en un día sin reto, el sistema SHALL llevarlo a la portada sin mostrar ningún mensaje en la pantalla de juego.

#### Scenario: Entrar en la pantalla de juego con el reto completado
- **WHEN** un jugador que ya completó el reto de hoy abre directamente la dirección de la pantalla de juego
- **THEN** se le lleva a la portada, donde ve "Ver tus resultados"

#### Scenario: Entrar en la pantalla de juego sin reto hoy
- **WHEN** un jugador abre directamente la dirección de la pantalla de juego un día sin reto
- **THEN** se le lleva a la portada, donde ve cuándo empieza el siguiente reto

## MODIFIED Requirements

### Requirement: Una partida por jugador y día
Cada jugador SHALL poder jugar el reto de un día de juego una sola vez. Al volver tras completarlo, el sistema SHALL ofrecerle ver sus resultados en lugar de permitir jugar de nuevo.

#### Scenario: Volver tras terminar
- **WHEN** un jugador que ya completó el reto de hoy abre el juego
- **THEN** la portada le ofrece "Ver tus resultados" en lugar de "Jugar", y desde ahí ve sus resultados de hoy y una cuenta atrás hasta el siguiente reto

#### Scenario: Intento de repetir desde otro dispositivo vinculado
- **WHEN** un jugador con email vinculado completa el reto en un dispositivo y lo abre en otro con la misma cuenta
- **THEN** el segundo dispositivo le ofrece "Ver tus resultados" y muestra los resultados ya obtenidos
