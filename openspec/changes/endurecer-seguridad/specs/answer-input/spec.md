# Spec Delta

## ADDED Requirements

### Requirement: Longitud máxima de las respuestas
El campo de respuesta MUST NOT admitir más de 100 caracteres. Una respuesta del contenido de más de 100 caracteres MUST hacer fallar la carga del contenido, sin publicar nada.

#### Scenario: Escribir más de 100 caracteres
- **WHEN** el jugador intenta escribir o pegar un texto de más de 100 caracteres en el campo de respuesta
- **THEN** el campo conserva solo los primeros 100 caracteres

#### Scenario: Respuesta del contenido demasiado larga
- **WHEN** un día del contenido tiene una respuesta de 101 caracteres
- **THEN** `pnpm content:check` y `pnpm content:push` fallan indicando el día, la pregunta y la respuesta
