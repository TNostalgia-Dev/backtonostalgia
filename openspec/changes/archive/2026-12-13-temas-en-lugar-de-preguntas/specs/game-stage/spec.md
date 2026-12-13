## MODIFIED Requirements

### Requirement: Pregunta sin respuestas, sin viaje
Si la pregunta cerró sin respuestas aceptadas, el botón SHALL decir "Siguiente tema" (o "Ver resultados" tras la tercera) en lugar de "Viajar". Al pulsarlo MUST NOT hacerse el salto: la siguiente pregunta empieza al momento.

#### Scenario: Sin respuestas, sin viaje
- **WHEN** la pregunta 1 cerró sin respuestas aceptadas
- **THEN** el revelado ofrece "Siguiente tema" en lugar de "Viajar"; al pulsarlo no hay estelas ni aceleración, el año del HUD no cambia y empieza la lectura de la pregunta 2
