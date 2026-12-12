# Spec Delta

## MODIFIED Requirements

### Requirement: Datos mínimos
El sistema SHALL tratar solo los datos necesarios para el juego: identificador del jugador, sus respuestas y partidas, ajustes, si lo elige, su nombre en el ranking, los grupos en los que está con su nombre en cada uno y, si lo crea, su código de cuenta, guardado solo como resumen criptográfico (hash). El sistema MUST NOT pedir ni guardar el email del jugador.

#### Scenario: Revisión de datos guardados
- **WHEN** se revisan los datos guardados de un jugador sin código de cuenta, sin nombre en el ranking y sin grupos
- **THEN** solo contienen su identificador anónimo, partidas, respuestas y ajustes

#### Scenario: Cuenta con código
- **WHEN** se revisan los datos guardados de un jugador con código de cuenta
- **THEN** no contienen ningún email real ni el código en claro

#### Scenario: Jugador con nombre en el ranking
- **WHEN** se revisan los datos guardados de un jugador que ha elegido nombre en el ranking
- **THEN** contienen además ese nombre, y ningún nombre anterior que haya cambiado o quitado

#### Scenario: Jugador en grupos
- **WHEN** se revisan los datos guardados de un jugador que está en grupos
- **THEN** contienen además a qué grupos pertenece y su nombre actual en cada uno, y nada de los grupos de los que salió, salvo que fue expulsado de ellos

## ADDED Requirements

### Requirement: Grupos en la política
La política de privacidad SHALL explicar que los grupos son opcionales; que el nombre del grupo, los nombres de sus miembros, sus puntos y su posición solo los ven los miembros de ese grupo; que las respuestas del día de cada miembro las ven los demás miembros que ya han terminado el reto de ese día; y que, al expulsar a alguien, se guarda que no puede volver a ese grupo.

#### Scenario: Leer sobre los grupos
- **WHEN** el jugador abre `/privacidad` y lee "Qué datos tratamos"
- **THEN** ve que en un grupo sus miembros ven su nombre en el grupo, sus puntos y, una vez han terminado el reto del día, sus respuestas de ese día
