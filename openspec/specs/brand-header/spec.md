# brand-header Specification

## Purpose

Define la marca del juego en la cabecera común de todas las pantallas: un letrero de neón que se anuncia bien a los lectores de pantalla, sigue el tema de la época y parpadea como un tubo de verdad, con una letra que a veces se funde hasta que el jugador la arregla.

## Requirements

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

### Requirement: El letrero se anuncia una sola vez
El letrero SHALL anunciarse a las tecnologías de asistencia una sola vez, con el texto "Back to Nostalgia". El letrero MUST NOT ser un enlace ni recibir el foco del teclado, y sus piezas decorativas (cada letra, "TO" y la flecha) MUST quedar ocultas para las tecnologías de asistencia.

#### Scenario: Lector de pantalla

- **WHEN** un lector de pantalla recorre la cabecera
- **THEN** anuncia "Back to Nostalgia" una vez, sin leer las letras por separado y sin anunciar ningún enlace en el letrero

#### Scenario: Pulsar el letrero

- **WHEN** el jugador está en `/cuenta` y hace clic en una letra encendida del letrero
- **THEN** sigue en `/cuenta`

#### Scenario: Recorrer con el teclado

- **WHEN** el jugador recorre la cabecera con Tab
- **THEN** el foco pasa por el botón para volver al inicio y los controles de audio, pero nunca por el letrero

### Requirement: Parpadeo aleatorio del letrero
A intervalos aleatorios, el letrero SHALL hacer parpadear una sola de sus piezas (una letra de "BACK" o de "NOSTALGIA", "TO" o la flecha), elegida al azar, con una ráfaga breve que imita un tubo de neón que pierde contacto, y después la pieza MUST volver a verse encendida. Mientras parpadea, la pieza apagada MUST seguir viéndose tenue, como un tubo sin luz, y no desaparecer. Ninguna ráfaga MUST superar tres destellos por segundo.

#### Scenario: Ráfaga de una letra

- **WHEN** el jugador deja la portada abierta en una época oscura
- **THEN** cada pocos segundos una pieza distinta, elegida al azar, parpadea brevemente y vuelve a encenderse, mientras el resto del letrero sigue encendido

#### Scenario: Pestaña en segundo plano

- **WHEN** el jugador cambia a otra pestaña y vuelve un rato después
- **THEN** el letrero no ha acumulado parpadeos pendientes y sigue parpadeando a su ritmo

#### Scenario: Época clara

- **WHEN** el jugador está en resultados con destino en los años 2010
- **THEN** ninguna pieza del letrero parpadea

### Requirement: Una letra puede fundirse
De forma ocasional, una ráfaga de parpadeo SHALL terminar con la letra apagada (fundida) en lugar de encendida. Solo las letras de "BACK" y "NOSTALGIA" SHALL poder fundirse; "TO" y la flecha MUST NOT fundirse. Como máximo una letra SHALL estar fundida a la vez, y ninguna MUST fundirse en los primeros 30 segundos desde que se carga la página. La letra fundida MUST seguir fundida al cambiar de pantalla y se enciende de nuevo al recargar la página.

#### Scenario: Primera letra fundida

- **WHEN** pasan más de 30 segundos y una ráfaga termina en fundido sobre la "G" de "NOSTALGIA"
- **THEN** la "G" se queda tenue, sin brillo, y el resto del letrero sigue encendido

#### Scenario: Ya hay una fundida

- **WHEN** hay una letra fundida y otra letra parpadea
- **THEN** la segunda vuelve a encenderse al acabar la ráfaga

#### Scenario: La flecha no se funde

- **WHEN** la flecha o "TO" parpadean
- **THEN** siempre vuelven a encenderse al acabar la ráfaga

#### Scenario: Recién cargada

- **WHEN** el jugador abre la página y la mira durante 30 segundos
- **THEN** ninguna letra se funde en ese tiempo

#### Scenario: Cambiar de pantalla

- **WHEN** hay una letra fundida y el jugador pasa de la portada a `/estadisticas`
- **THEN** la misma letra sigue fundida en la cabecera

### Requirement: La letra fundida se enciende al tercer clic
Cada clic o toque sobre la letra fundida SHALL mostrar un intento de encendido: un chispazo breve tras el que la letra vuelve a quedarse apagada, y el segundo intento MUST durar más que el primero. Al tercer clic en total, sin importar el tiempo entre clics, la letra SHALL chisporrotear y quedarse encendida.

#### Scenario: Tres clics

- **WHEN** hay una letra fundida y el jugador hace clic en ella tres veces
- **THEN** tras el primer y el segundo clic la letra chisporrotea y vuelve a apagarse, el segundo chispazo más largo, y tras el tercero se queda encendida

#### Scenario: Clics espaciados

- **WHEN** el jugador hace clic una vez en la letra fundida, espera un minuto y hace clic dos veces más
- **THEN** la letra se queda encendida tras el último clic

#### Scenario: Clic en otra letra

- **WHEN** hay una letra fundida y el jugador hace clic en una letra encendida
- **THEN** la letra fundida sigue apagada y su cuenta de clics no cambia

#### Scenario: Después de arreglarla

- **WHEN** el jugador acaba de encender la letra fundida
- **THEN** el letrero sigue parpadeando al azar y, más adelante, otra letra (o la misma) puede volver a fundirse

### Requirement: La letra fundida se puede pulsar
Mientras hay una letra fundida, el puntero SHALL indicar que se puede pulsar solo sobre esa letra, y los toques seguidos sobre ella MUST NOT provocar zoom por doble toque en pantallas táctiles. El texto del letrero MUST NOT poder seleccionarse, ni con clics seguidos ni arrastrando.

#### Scenario: Puntero sobre la letra fundida

- **WHEN** hay una letra fundida y el jugador pasa el puntero por encima de ella y luego por una letra encendida
- **THEN** sobre la letra fundida el puntero es el de pulsar y sobre la encendida es el normal

#### Scenario: Toques seguidos en el móvil

- **WHEN** el jugador toca tres veces seguidas la letra fundida en una pantalla táctil
- **THEN** la página no hace zoom y la letra se enciende

#### Scenario: Triple clic sin selección

- **WHEN** el jugador hace triple clic sobre el letrero o arrastra el puntero por encima de sus letras
- **THEN** no se selecciona ningún texto del letrero

### Requirement: Letrero quieto con movimiento reducido
Si el jugador tiene activado `prefers-reduced-motion: reduce`, el letrero MUST NOT parpadear ni fundir ninguna letra, y SHALL verse siempre encendido.

#### Scenario: Movimiento reducido

- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y deja la portada abierta varios minutos
- **THEN** el letrero se ve encendido y quieto todo el tiempo

### Requirement: El letrero se enciende al aparecer
Al aparecer el letrero, sus piezas SHALL encenderse en orden, de "BACK" a "NOSTALGIA", cada una con un único chispazo antes de quedarse encendida, y todo el letrero MUST estar encendido en menos de 1,5 segundos. Después, de vez en cuando, una sombra SHALL recorrer la flecha de la cola a la punta. Con movimiento reducido o en las épocas claras, el letrero MUST verse encendido desde el principio y sin la sombra.

#### Scenario: Abrir la portada
- **WHEN** el jugador abre la portada en una época oscura
- **THEN** las piezas del letrero se encienden una tras otra y en menos de 1,5 segundos está todo encendido

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y abre la portada
- **THEN** el letrero aparece encendido y la flecha no se anima
