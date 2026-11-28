# Spec Delta

## ADDED Requirements

### Requirement: Inicio de la partida desde la portada
La portada SHALL mostrar las reglas del reto, incluidas la fase de lectura de 3 segundos y el minuto para responder. Pulsar "Jugar" en la portada con el reto de hoy sin empezar SHALL iniciar la primera pregunta de inmediato, sin una pantalla intermedia de confirmación.

#### Scenario: Pulsar Jugar en la portada
- **WHEN** un jugador que aún no ha empezado el reto de hoy pulsa "Jugar" en la portada
- **THEN** empieza la fase de lectura de la pregunta 1 sin pasar por otra pantalla

#### Scenario: Reglas visibles antes de jugar
- **WHEN** un jugador abre la portada
- **THEN** ve que tendrá 3 segundos para leer cada pregunta y 1 minuto para responder

### Requirement: El reloj solo arranca desde la portada
El sistema MUST NOT iniciar la primera pregunta del día si el jugador no ha pulsado "Jugar" en la portada. Si entra en la pantalla de juego de otra forma con el reto de hoy sin empezar, el sistema SHALL llevarlo a la portada. Los accesos a jugar desde otras pantallas SHALL llevar a la portada.

#### Scenario: Entrar en la pantalla de juego por la URL
- **WHEN** un jugador que aún no ha empezado el reto de hoy abre directamente la dirección de la pantalla de juego
- **THEN** se le lleva a la portada y la pregunta 1 no se inicia

#### Scenario: Jugar desde Resultados o Estadísticas
- **WHEN** un jugador pulsa "Jugar" en Resultados o en Estadísticas
- **THEN** llega a la portada

#### Scenario: Reanudar una partida a medias
- **WHEN** un jugador con una pregunta en curso o revelada abre directamente la pantalla de juego
- **THEN** continúa la partida en el punto correspondiente, sin pasar por la portada
