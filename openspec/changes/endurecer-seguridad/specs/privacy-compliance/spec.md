# Spec Delta

## ADDED Requirements

### Requirement: Borrado de identidades anónimas inactivas
El sistema SHALL borrar automáticamente, con todos sus datos de juego, las identidades anónimas sin email vinculado que no tengan ninguna partida empezada en los últimos 365 días y que se crearon hace más de 365 días. Las identidades con email vinculado MUST NOT borrarse por inactividad.

#### Scenario: Identidad anónima inactiva
- **WHEN** una identidad anónima creada hace más de 365 días no ha empezado ninguna partida en los últimos 365 días
- **THEN** a más tardar al día siguiente se borran la identidad, sus partidas y sus respuestas

#### Scenario: Identidad anónima activa
- **WHEN** una identidad anónima creada hace más de 365 días empezó una partida hace menos de 365 días
- **THEN** no se borra

#### Scenario: Identidad con email vinculado
- **WHEN** una identidad con email vinculado lleva más de 365 días sin jugar
- **THEN** no se borra

### Requirement: Plazo de conservación en la política
La política de privacidad SHALL indicar que los datos de quien juega sin email se borran automáticamente tras 365 días sin jugar, y que los de una cuenta con email se conservan hasta que el jugador la borre.

#### Scenario: Leer el plazo de conservación
- **WHEN** el jugador abre `/privacidad` y lee la sección "Cuánto tiempo los guardamos"
- **THEN** ve que, si juega sin email, sus datos se borran automáticamente tras 365 días sin jugar
