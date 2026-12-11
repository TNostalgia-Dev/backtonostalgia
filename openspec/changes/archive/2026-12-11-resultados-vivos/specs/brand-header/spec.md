# Spec Delta

## MODIFIED Requirements

### Requirement: Letrero de neón en la cabecera
Todas las pantallas salvo `/jugar` y la pantalla final (`/resultados`) SHALL mostrar en la cabecera el nombre "Back to Nostalgia" como un letrero de neón: "BACK", "TO" y "NOSTALGIA" con contorno luminoso en la tipografía display del juego, "TO" más pequeño, y una flecha también perfilada que apunta hacia "BACK" con franjas de velocidad en la cola. El letrero MUST NOT ser una imagen ráster.

#### Scenario: Cabecera en escritorio

- **WHEN** el jugador abre la portada en una pantalla ancha
- **THEN** ve el letrero en dos líneas, "BACK" seguido de la flecha y debajo "TO NOSTALGIA", más grande que en el móvil, con aspecto de tubo de neón, y la cabecera no carga ninguna imagen de logo

#### Scenario: Pantalla estrecha

- **WHEN** el jugador abre el juego en una pantalla de 360 px de ancho
- **THEN** el letrero se reparte en dos líneas, "BACK" seguido de la flecha y debajo "TO NOSTALGIA", completo y sin desbordar ni cortarse

#### Scenario: Pantalla de juego

- **WHEN** el jugador está en `/jugar`
- **THEN** la cabecera no muestra el letrero

#### Scenario: Pantalla final

- **WHEN** el jugador está en `/resultados`
- **THEN** la cabecera no muestra el letrero, y sí el botón para volver al inicio y los controles de audio

#### Scenario: Volver de la pantalla final

- **WHEN** el jugador sale de `/resultados` a `/estadisticas`
- **THEN** vuelve a ver el letrero, con los colores del tema base

### Requirement: Parpadeo aleatorio del letrero
A intervalos aleatorios, el letrero SHALL hacer parpadear una sola de sus piezas (una letra de "BACK" o de "NOSTALGIA", "TO" o la flecha), elegida al azar, con una ráfaga breve que imita un tubo de neón que pierde contacto, y después la pieza MUST volver a verse encendida. Mientras parpadea, la pieza apagada MUST seguir viéndose tenue, como un tubo sin luz, y no desaparecer. Ninguna ráfaga MUST superar tres destellos por segundo.

#### Scenario: Ráfaga de una letra

- **WHEN** el jugador deja la portada abierta
- **THEN** cada pocos segundos una pieza distinta, elegida al azar, parpadea brevemente y vuelve a encenderse, mientras el resto del letrero sigue encendido

#### Scenario: Pestaña en segundo plano

- **WHEN** el jugador cambia a otra pestaña y vuelve un rato después
- **THEN** el letrero no ha acumulado parpadeos pendientes y sigue parpadeando a su ritmo

#### Scenario: Época clara

- **WHEN** el jugador está en la pantalla final con destino en los años 2010
- **THEN** no ve el letrero, así que ninguna pieza parpadea

### Requirement: El letrero se enciende al aparecer
Al aparecer el letrero, sus piezas SHALL encenderse en orden, de "BACK" a "NOSTALGIA", cada una con un único chispazo antes de quedarse encendida, y todo el letrero MUST estar encendido en menos de 1,5 segundos. Después, de vez en cuando, una sombra SHALL recorrer la flecha de la cola a la punta. Con movimiento reducido, el letrero MUST verse encendido desde el principio y sin la sombra.

#### Scenario: Abrir la portada
- **WHEN** el jugador abre la portada
- **THEN** las piezas del letrero se encienden una tras otra y en menos de 1,5 segundos está todo encendido

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y abre la portada
- **THEN** el letrero aparece encendido y la flecha no se anima

## REMOVED Requirements

### Requirement: El letrero sigue el tema de la época
**Reason**: El tema de época solo se aplica en la pantalla final, que ya no muestra el letrero, y dejan de existir las épocas de fondo claro.
**Migration**: El letrero usa siempre los colores del tema base. La época se ve en el escenario de la pantalla final (spec time-travel-results, "Estética de época").
