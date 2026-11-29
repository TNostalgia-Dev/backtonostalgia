# brand-header Specification

## Purpose

Define la marca del juego en la cabecera común de todas las pantallas: un letrero de neón que lleva al inicio, se anuncia bien a los lectores de pantalla y sigue el tema de la época.

## Requirements

### Requirement: Letrero de neón en la cabecera
Todas las pantallas SHALL mostrar en la cabecera el nombre "Back to Nostalgia" como un letrero de neón: "BACK", "TO" y "NOSTALGIA" con contorno luminoso en la tipografía display del juego, "TO" más pequeño, y una flecha también perfilada que apunta hacia "BACK" con franjas de velocidad en la cola. El letrero MUST NOT ser una imagen ráster.

#### Scenario: Cabecera en escritorio

- **WHEN** el jugador abre la portada en una pantalla ancha
- **THEN** ve en una línea "BACK", la flecha apuntando a "BACK" con "TO" debajo y "NOSTALGIA", con aspecto de tubo de neón, y la cabecera no carga ninguna imagen de logo

#### Scenario: Pantalla estrecha

- **WHEN** el jugador abre el juego en una pantalla de 360 px de ancho
- **THEN** el letrero se reparte en dos líneas, "BACK" seguido de la flecha y debajo "TO NOSTALGIA", completo y sin desbordar ni cortarse

### Requirement: El letrero lleva al inicio
El letrero SHALL ser un enlace a la portada con el nombre accesible "Back to Nostalgia: inicio". Sus piezas decorativas (cada palabra por separado y el reloj) MUST quedar ocultas para las tecnologías de asistencia, de modo que el enlace se anuncie una sola vez.

#### Scenario: Volver al inicio desde otra pantalla

- **WHEN** el jugador está en `/cuenta` y pulsa el letrero
- **THEN** llega a la portada

#### Scenario: Lector de pantalla

- **WHEN** un lector de pantalla recorre la cabecera
- **THEN** anuncia un único enlace "Back to Nostalgia: inicio", sin leer las letras ni el reloj por separado

### Requirement: El letrero responde al foco y al puntero
Al pasar el puntero por encima del letrero o al darle el foco con el teclado, el letrero SHALL encenderse con más brillo. Si el jugador tiene activado `prefers-reduced-motion: reduce`, el cambio MUST producirse sin transición.

#### Scenario: Foco con teclado

- **WHEN** el jugador llega al letrero con Tab
- **THEN** el letrero brilla más y el anillo de foco del sistema es visible

#### Scenario: Movimiento reducido

- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y pasa el puntero por encima del letrero
- **THEN** el letrero cambia de brillo al instante, sin animación

### Requirement: El letrero sigue el tema de la época
Los colores del letrero SHALL salir del tema activo, de modo que en la pantalla de resultados adopte la paleta de la época alcanzada. En las épocas de fondo claro el letrero MUST verse con contorno sólido y sin halo de neón, con contraste suficiente sobre el fondo.

#### Scenario: Época oscura

- **WHEN** el jugador llega a resultados con destino en los años 80
- **THEN** el letrero usa los colores de acento de esa época, con su brillo de neón

#### Scenario: Época clara

- **WHEN** el jugador llega a resultados con destino en los años 2010
- **THEN** el letrero se ve con contorno sólido en los colores de esa época, sin halo, y se lee bien sobre el fondo claro

#### Scenario: Volver al tema base

- **WHEN** el jugador sale de resultados a la portada
- **THEN** el letrero vuelve a los colores del tema base
