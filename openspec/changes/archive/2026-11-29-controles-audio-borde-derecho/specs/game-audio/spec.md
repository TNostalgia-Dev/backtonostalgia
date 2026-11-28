# Spec Delta

## ADDED Requirements

### Requirement: Posición de los controles de audio
En todas las pantallas, los controles de audio SHALL mostrarse en la parte superior de la cabecera, alineados con el borde derecho de la ventana y separados de él solo por el margen lateral de la página, sea cual sea el ancho de la ventana.

#### Scenario: Pantalla ancha
- **WHEN** el jugador abre cualquier pantalla en una ventana de 1600 px de ancho
- **THEN** los controles de efectos y música aparecen arriba a la derecha, junto al borde derecho de la ventana, y no dentro de una columna centrada

#### Scenario: Pantalla estrecha
- **WHEN** el jugador abre el juego en una pantalla de 360 px de ancho
- **THEN** los controles aparecen arriba a la derecha, junto al borde, completos y sin desbordar
