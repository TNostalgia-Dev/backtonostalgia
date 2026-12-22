## MODIFIED Requirements

### Requirement: Coche en la autopista
En todas las pantallas, el escenario SHALL mostrar un coche pequeño, visto desde detrás (la ilustración del proyecto, `public/delorean.webp`), que circula a media autopista sin flotar, con una vibración corta de vez en cuando, a intervalos irregulares. El coche SHALL quedar por detrás del contenido y MUST NOT anunciarse a las tecnologías de asistencia. Un toque sobre cualquier contenido (botón, enlace, campo, texto, tarjeta u otro componente) MUST llegar a él y MUST NOT hacer volar el coche.

#### Scenario: Portada
- **WHEN** el jugador abre la portada en una ventana de 1280 × 800 px
- **THEN** ve el coche en la autopista, centrado en horizontal y entre el horizonte y el borde inferior, con el letrero y el botón "Jugar" por delante

#### Scenario: Pulsar sobre el coche
- **WHEN** el jugador pulsa en la zona donde se ve el coche, encima de un enlace o un botón
- **THEN** el clic llega al enlace o al botón y el coche no despega

#### Scenario: Pulsar sobre un texto encima del coche
- **WHEN** el jugador pulsa sobre las letras de un texto que se ve encima del coche
- **THEN** el coche no despega

#### Scenario: Pulsar sobre una tarjeta encima del coche
- **WHEN** el jugador pulsa sobre una tarjeta o el dock que tapan el coche, aunque sea en una zona sin texto
- **THEN** el coche no despega

#### Scenario: Lector de pantalla
- **WHEN** un lector de pantalla recorre cualquier pantalla
- **THEN** no encuentra ningún elemento que corresponda al coche

## ADDED Requirements

### Requirement: Vuelo con propulsores al pulsar el coche
Al pulsarlo en crucero, fuera de cualquier elemento interactivo, el coche SHALL hacer un vuelo de unos 2 s:
1. sube recto, un ancho de coche, y en el último tramo da una vuelta de 360° en el plano de la pantalla, en un sentido al azar, que acaba arriba;
2. arriba se para un instante y cae cada vez más deprisa; casi en el suelo frena y aterriza con un traqueteo corto.

MUST NOT quedarse sostenido en el aire, moverse en horizontal ni cambiar de tamaño, y el fondo MUST NOT temblar.

#### Scenario: Vuelo en la portada
- **WHEN** el jugador pulsa sobre el coche en la portada, fuera del botón "Jugar"
- **THEN** el coche sube recto con chorros azul pálido y vapor blanco debajo, da una vuelta completa sobre sí mismo mientras acaba de subir, cae desde arriba cada vez más deprisa, frena justo antes del suelo y traquetea al tocarlo, en unos 2 s

#### Scenario: Vuelo mientras se responde
- **WHEN** el jugador está respondiendo una pregunta en /jugar y pulsa sobre el coche, fuera del dock y de sus botones
- **THEN** el coche hace el vuelo y la pregunta sigue igual

### Requirement: Cursor de mano sobre el coche
Con un ratón, al pasar por encima del coche cuando un toque lo haría volar, el puntero SHALL ser una mano, como sobre un enlace. Encima de cualquier contenido, durante el vuelo, durante el salto y con movimiento reducido, el puntero MUST NOT cambiar por el coche.

#### Scenario: Puntero sobre el coche
- **WHEN** el jugador pasa el ratón por encima del coche en la portada, fuera del botón "Jugar", de los textos y de cualquier otro contenido
- **THEN** el puntero es una mano, y vuelve a ser el normal al apartarlo del coche

#### Scenario: Puntero durante el vuelo
- **WHEN** el jugador pulsa el coche y mueve el ratón mientras el coche vuela
- **THEN** el puntero no es una mano

### Requirement: Propulsores de hidrógeno
El coche SHALL mostrar chorros de hidrógeno hacia abajo al despegar y en el tramo final de la bajada, casi en el suelo, y ninguno mientras cae. Durante todo el giro SHALL tener solo dos: bajo la rueda del lado contrario al giro, hacia abajo, y en lo alto del escape del lado del giro, hacia arriba. MUST NOT tener chorros laterales. Cada chorro SHALL verse como una llama azul pálida, casi invisible, con vapor blanco. Al aterrizar, los chorros SHALL apagarse.

#### Scenario: Chorros en el vuelo
- **WHEN** el coche sube tras pulsarlo
- **THEN** debajo de él se ven una llama azul pálida y vapor blanco y, al aterrizar, ya no sale ninguno

#### Scenario: Chorros en la bajada
- **WHEN** el coche cae desde lo más alto
- **THEN** no sale ningún chorro hasta que está casi en el suelo, y entonces salen los dos de abajo mientras frena

#### Scenario: Chorros en el giro
- **WHEN** el coche gira hacia la derecha
- **THEN** de principio a fin de la vuelta solo salen dos chorros: uno hacia abajo bajo la rueda izquierda y otro hacia arriba desde lo alto del escape derecho; girando hacia la izquierda, al revés

### Requirement: Un solo vuelo a la vez
Los toques sobre el coche mientras vuela MUST NOT empezar otro vuelo ni alargar el que está en curso.

#### Scenario: Toque durante el vuelo
- **WHEN** el coche está en el aire y el jugador vuelve a pulsar sobre él
- **THEN** el vuelo sigue igual, sin empezar otro ni encadenar otra vuelta

### Requirement: Sin vuelo durante el salto
Desde que empieza un salto hasta que el coche vuelve a su sitio de crucero, un toque sobre el coche MUST NOT hacerlo volar.

#### Scenario: Toque durante el salto
- **WHEN** el escenario está en pleno salto entre preguntas y el jugador pulsa donde se ve el coche
- **THEN** el salto sigue igual y el coche no hace el vuelo

### Requirement: El salto corta el vuelo
Si empieza un salto con el coche volando, el coche SHALL volver a la carretera en unos 200 ms. El salto MUST arrancar en el mismo instante y durar lo mismo que sin vuelo.

#### Scenario: Viajar con el coche en el aire
- **WHEN** el coche está girando en el aire y el jugador pulsa "Viajar" tras una pregunta de 14 puntos
- **THEN** el coche vuelve a la carretera en unos 200 ms y el salto arranca en el acto, con la misma duración que si el coche no hubiera volado

### Requirement: Sin vuelo con movimiento reducido
Con `prefers-reduced-motion: reduce`, el coche MUST NOT volar al pulsarlo.

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y pulsa sobre el coche
- **THEN** el coche sigue aparcado en su sitio
