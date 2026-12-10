# Spec Delta

## MODIFIED Requirements

### Requirement: Respuestas múltiples por pregunta
Durante el periodo de respuesta, el jugador SHALL poder enviar tantas respuestas como quiera; cada respuesta aceptada se añade a su lista para esa pregunta. La lista MUST NOT mostrarse mientras la pregunta está abierta: el jugador solo ve que cada respuesta ha entrado y cuántas lleva.

#### Scenario: Varias respuestas
- **WHEN** el jugador envía "llaves", "móvil" y "cartera" en la pregunta "Cosas que puedes llevar en el bolsillo"
- **THEN** las tres quedan aceptadas, el contador de respuestas muestra 3 y no se ve ninguna lista de respuestas ni su rareza

#### Scenario: Ver las respuestas al cerrar
- **WHEN** se cierra la pregunta con esas tres respuestas aceptadas
- **THEN** el jugador ve "llaves", "móvil" y "cartera" en el revelado
