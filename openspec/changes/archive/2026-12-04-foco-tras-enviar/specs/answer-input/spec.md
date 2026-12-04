# Spec Delta

## ADDED Requirements

### Requirement: Foco tras enviar
Tras enviar una respuesta, el campo de respuesta SHALL tener el foco para que el jugador pueda escribir la siguiente sin volver a tocarlo, tanto si la respuesta se acepta, se repite o no es válida. El sistema MUST NOT impedir que el jugador mueva el foco a otro elemento mientras no envía.

#### Scenario: Enviar con el botón
- **WHEN** el jugador escribe "cartera" y pulsa el botón Enviar
- **THEN** el campo queda vacío y con el foco

#### Scenario: Enviar con Enter
- **WHEN** el jugador escribe "cartera" y pulsa Enter
- **THEN** el campo queda vacío y con el foco

#### Scenario: Tocar la sugerencia
- **WHEN** aparece la sugerencia "Cartera" y el jugador la toca
- **THEN** se envía "Cartera" y el campo queda con el foco

#### Scenario: Respuesta no válida
- **WHEN** el jugador envía "xyz" con el botón Enviar
- **THEN** el campo conserva "xyz" y tiene el foco para corregirlo

#### Scenario: Mover el foco sin enviar
- **WHEN** el campo tiene el foco y el jugador pulsa Tab
- **THEN** el foco pasa al siguiente elemento y no vuelve al campo
