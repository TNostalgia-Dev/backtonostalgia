# Spec Delta

## MODIFIED Requirements

### Requirement: Datos mínimos
El sistema SHALL tratar solo los datos necesarios para el juego: identificador del jugador, sus respuestas y partidas, ajustes, si lo elige, su nombre en el ranking y, si lo crea, su código de cuenta, guardado solo como resumen criptográfico (hash). El sistema MUST NOT pedir ni guardar el email del jugador.

#### Scenario: Revisión de datos guardados
- **WHEN** se revisan los datos guardados de un jugador sin código de cuenta ni nombre en el ranking
- **THEN** solo contienen su identificador anónimo, partidas, respuestas y ajustes

#### Scenario: Cuenta con código
- **WHEN** se revisan los datos guardados de un jugador con código de cuenta
- **THEN** no contienen ningún email real ni el código en claro

#### Scenario: Jugador con nombre en el ranking
- **WHEN** se revisan los datos guardados de un jugador que ha elegido nombre en el ranking
- **THEN** contienen además ese nombre, y ningún nombre anterior que haya cambiado o quitado

## ADDED Requirements

### Requirement: Nombre del ranking en la política
La política de privacidad SHALL explicar que el nombre del ranking es opcional, que lo ve cualquier jugador del juego junto a sus puntos y su posición, que se puede cambiar o quitar en cualquier momento desde "Tu cuenta" y que se borra con la cuenta o con el borrado automático por inactividad.

#### Scenario: Leer sobre el nombre del ranking
- **WHEN** el jugador abre `/privacidad` y lee "Qué datos tratamos"
- **THEN** ve que el nombre del ranking es opcional y público para el resto de jugadores junto a sus puntos, y que puede cambiarlo o quitarlo desde "Tu cuenta"
