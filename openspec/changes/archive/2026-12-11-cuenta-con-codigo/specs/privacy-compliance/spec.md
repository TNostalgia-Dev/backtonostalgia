# Spec Delta

## MODIFIED Requirements

### Requirement: Datos mínimos
El sistema SHALL tratar solo los datos necesarios para el juego: identificador del jugador, sus respuestas y partidas, ajustes y, si lo crea, su código de cuenta, guardado solo como resumen criptográfico (hash). El sistema MUST NOT pedir ni guardar el email del jugador.

#### Scenario: Revisión de datos guardados
- **WHEN** se revisan los datos guardados de un jugador sin código de cuenta
- **THEN** solo contienen su identificador anónimo, partidas, respuestas y ajustes

#### Scenario: Cuenta con código
- **WHEN** se revisan los datos guardados de un jugador con código de cuenta
- **THEN** no contienen ningún email real ni el código en claro

### Requirement: Plazo de conservación en la política
La política de privacidad SHALL indicar que los datos de quien juega sin código de cuenta se borran automáticamente tras 365 días sin jugar, y que los de una cuenta con código se conservan hasta que el jugador la borre.

#### Scenario: Leer el plazo de conservación
- **WHEN** el jugador abre `/privacidad` y lee la sección "Cuánto tiempo los guardamos"
- **THEN** ve que, si juega sin código de cuenta, sus datos se borran automáticamente tras 365 días sin jugar, y que con código se conservan hasta que borre su cuenta

#### Scenario: Sin emails en la política
- **WHEN** el jugador lee "Qué datos tratamos" y "Encargados del tratamiento"
- **THEN** no aparece el email del jugador entre los datos tratados ni el envío de emails entre las tareas de los encargados

## ADDED Requirements

### Requirement: Borrado de identidades sin código inactivas
El sistema SHALL borrar automáticamente, con todos sus datos de juego, las identidades anónimas (sin código de cuenta) que no tengan ninguna partida empezada en los últimos 365 días y que se crearon hace más de 365 días. Las identidades con código de cuenta MUST NOT borrarse por inactividad.

#### Scenario: Identidad anónima inactiva
- **WHEN** una identidad anónima creada hace más de 365 días no ha empezado ninguna partida en los últimos 365 días
- **THEN** a más tardar al día siguiente se borran la identidad, sus partidas y sus respuestas

#### Scenario: Identidad anónima activa
- **WHEN** una identidad anónima creada hace más de 365 días empezó una partida hace menos de 365 días
- **THEN** no se borra

#### Scenario: Identidad con código de cuenta
- **WHEN** una identidad con código de cuenta lleva más de 365 días sin jugar
- **THEN** no se borra

## REMOVED Requirements

### Requirement: Borrado de identidades anónimas inactivas
**Reason**: Distinguía las identidades con o sin email vinculado, y el juego deja de tratar emails. La sustituye "Borrado de identidades sin código inactivas", con la misma regla de 365 días aplicada a las identidades sin código de cuenta.
**Migration**: Ninguna en los datos: la purga diaria sigue borrando las identidades anónimas, y tener código equivale a no ser anónima. La migración vuelve anónimas las cuentas con email real, a las que se aplica la purga.
