# Spec Delta

## MODIFIED Requirements

### Requirement: Rareza oculta hasta el cierre
Durante el periodo de respuesta, el sistema MUST NOT mostrar la rareza ni los puntos de las respuestas aceptadas.

#### Scenario: Pregunta en curso
- **WHEN** el jugador tiene respuestas aceptadas y la pregunta sigue abierta
- **THEN** solo ve cuántas respuestas lleva, sin su rareza ni sus puntos
