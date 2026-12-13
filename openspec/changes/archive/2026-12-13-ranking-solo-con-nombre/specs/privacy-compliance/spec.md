## MODIFIED Requirements

### Requirement: Nombre del ranking en la política
La política de privacidad SHALL explicar que el nombre del ranking es opcional, que lo ven los jugadores que también tienen nombre, junto a sus puntos y su posición, que se puede cambiar o quitar en cualquier momento desde "Tu cuenta" y que se borra con la cuenta o con el borrado automático por inactividad. También SHALL explicar que, si se retira un nombre por ofensivo, se guarda ese nombre, sin relación con ninguna cuenta, para que nadie lo vuelva a usar.

#### Scenario: Leer sobre el nombre del ranking
- **WHEN** el jugador abre `/privacidad` y lee "Qué datos tratamos"
- **THEN** ve que el nombre del ranking es opcional y que lo ven, junto a sus puntos, los jugadores que también tienen nombre, y que puede cambiarlo o quitarlo desde "Tu cuenta"

#### Scenario: Leer sobre los nombres retirados
- **WHEN** el jugador abre `/privacidad` y lee "Qué datos tratamos"
- **THEN** ve que un nombre retirado por ofensivo se guarda sin relación con ninguna cuenta, solo para que nadie lo vuelva a usar

## ADDED Requirements

### Requirement: Nombres bloqueados sin datos del jugador
La lista de nombres bloqueados SHALL guardar solo el nombre y cuándo se bloqueó. MUST NOT guardar a qué jugador perteneció, y borrar la cuenta de ese jugador no SHALL desbloquear el nombre.

#### Scenario: Revisión de un nombre bloqueado
- **WHEN** se revisan los datos de un nombre bloqueado
- **THEN** solo contienen el nombre y la fecha del bloqueo, sin el identificador de ningún jugador
