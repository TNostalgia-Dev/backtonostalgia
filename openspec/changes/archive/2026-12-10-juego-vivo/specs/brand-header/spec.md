# Spec Delta

## MODIFIED Requirements

### Requirement: Letrero de neón en la cabecera
Todas las pantallas salvo `/jugar` SHALL mostrar en la cabecera el nombre "Back to Nostalgia" como un letrero de neón: "BACK", "TO" y "NOSTALGIA" con contorno luminoso en la tipografía display del juego, "TO" más pequeño, y una flecha también perfilada que apunta hacia "BACK" con franjas de velocidad en la cola. El letrero MUST NOT ser una imagen ráster.

#### Scenario: Cabecera en escritorio

- **WHEN** el jugador abre la portada en una pantalla ancha
- **THEN** ve el letrero en dos líneas, "BACK" seguido de la flecha y debajo "TO NOSTALGIA", más grande que en el móvil, con aspecto de tubo de neón, y la cabecera no carga ninguna imagen de logo

#### Scenario: Pantalla estrecha

- **WHEN** el jugador abre el juego en una pantalla de 360 px de ancho
- **THEN** el letrero se reparte en dos líneas, "BACK" seguido de la flecha y debajo "TO NOSTALGIA", completo y sin desbordar ni cortarse

#### Scenario: Pantalla de juego

- **WHEN** el jugador está en `/jugar`
- **THEN** la cabecera no muestra el letrero

## ADDED Requirements

### Requirement: El letrero se enciende al aparecer
Al aparecer el letrero, sus piezas SHALL encenderse en orden, de "BACK" a "NOSTALGIA", cada una con un único chispazo antes de quedarse encendida, y todo el letrero MUST estar encendido en menos de 1,5 segundos. Después, de vez en cuando, una sombra SHALL recorrer la flecha de la cola a la punta. Con movimiento reducido o en las épocas claras, el letrero MUST verse encendido desde el principio y sin la sombra.

#### Scenario: Abrir la portada
- **WHEN** el jugador abre la portada en una época oscura
- **THEN** las piezas del letrero se encienden una tras otra y en menos de 1,5 segundos está todo encendido

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y abre la portada
- **THEN** el letrero aparece encendido y la flecha no se anima
