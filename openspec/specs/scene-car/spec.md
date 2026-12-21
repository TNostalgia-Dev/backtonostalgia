# scene-car Specification

## Purpose

Define el coche que circula por la autopista de neón del escenario y cómo protagoniza el viaje en el tiempo: acelera o despega en cada salto según los años que se retroceden, con el temblor del fondo y la vibración que lo acompañan.

## Requirements

### Requirement: Coche en la autopista
En todas las pantallas, el escenario SHALL mostrar un coche pequeño, visto desde detrás (la ilustración del proyecto, `public/delorean.webp`), que circula a media autopista sin flotar: estable, con una vibración corta de vez en cuando, a intervalos irregulares. El coche SHALL quedar por detrás del contenido, MUST NOT recibir clics ni toques y MUST NOT anunciarse a las tecnologías de asistencia.

#### Scenario: Portada
- **WHEN** el jugador abre la portada en una ventana de 1280 × 800 px
- **THEN** ve el coche en la autopista, centrado en horizontal y entre el horizonte y el borde inferior, con el letrero y el botón "Jugar" por delante

#### Scenario: Pulsar sobre el coche
- **WHEN** el jugador pulsa en la zona donde se ve el coche, encima de un enlace o un botón
- **THEN** el clic llega al enlace o al botón

#### Scenario: Lector de pantalla
- **WHEN** un lector de pantalla recorre cualquier pantalla
- **THEN** no encuentra ningún elemento que corresponda al coche

### Requirement: Colores de la época
El halo del coche y su estela SHALL tomar sus colores del tema de la época que se ve en cada momento, de modo que cambian de color cuando cambia la época del escenario. La ilustración del coche conserva sus propios colores.

#### Scenario: Llegada a otra época
- **WHEN** el último salto lleva al jugador a una época distinta de la del tema base
- **THEN** al llegar a esa época el halo y la estela del coche se ven con los colores de esa época, igual que la autopista

### Requirement: Arranque por la carretera
Al empezar cualquier salto, el coche SHALL acelerar por la autopista, sin despegar hasta haber cogido velocidad (más de un segundo), con una estela de neón detrás y una línea fina que sale de cada rueda. La velocidad que transmite el coche (su estela, sus líneas y el avance de la autopista) SHALL ser la misma que muestran las estrellas: SHALL crecer a la vez, desde crucero, y MUST NOT verse un coche rápido con estrellas lentas ni al revés.

#### Scenario: Arranque
- **WHEN** la pregunta cerró con 14 puntos y el jugador pulsa "Viajar"
- **THEN** el coche corre por la autopista más de un segundo mientras las estrellas empiezan a estirarse, la autopista acelera al mismo ritmo que ellas, y su estela y las líneas de las ruedas se alargan a la vez que las estelas de las estrellas

### Requirement: Autopista a la velocidad de las estrellas
Mientras el coche corre por la autopista y carga el salto, el borde inferior de la autopista SHALL avanzar tan rápido como las estrellas que pasan a su misma distancia del horizonte.

#### Scenario: Carga con la autopista visible
- **WHEN** el coche carga el salto con la autopista todavía visible
- **THEN** las líneas de la autopista más cercanas pasan a la misma velocidad que las estelas de las estrellas a esa altura, por encima del horizonte

### Requirement: Despegue en J
En el último tramo del arranque, el coche SHALL despegar hacia su sitio de carga, más cerca de la cámara y a un lado elegido al azar, por una curva en J: sube casi recto y se va girando hacia su lado, ladeándose en la curva, sin volver atrás ni pasarse. Justo al empezar SHALL alejarse un poco y desde ahí solo acercarse, frenando hasta posarse en su sitio. Al despegar, las líneas de las ruedas SHALL apagarse.

#### Scenario: Despegue en J
- **WHEN** el coche despega en un salto
- **THEN** sube casi recto desde la carretera, se hace un poco más pequeño al principio, se va girando y ladeando hacia su lado mientras crece y se posa frenando en su sitio de carga, sin pasarse

### Requirement: Carga del salto
En su sitio de carga, el coche SHALL cargar el salto: vibrar cada vez con más fuerza y encender sus escapes (los bloques de encima de los pilotos). Mientras carga, las estrellas y la autopista SHALL mantener su velocidad.

#### Scenario: Carga del salto
- **WHEN** el coche ha llegado a su sitio de carga
- **THEN** se ve más grande que en la carretera, a la izquierda o a la derecha del centro, vibrando cada vez más y con los escapes encendidos, mientras las estrellas siguen a la misma velocidad

### Requirement: Viaje a toda velocidad
Cuando el coche está cargado, las estrellas SHALL pasar a toda velocidad y el coche SHALL dejar de vibrar, alejarse hacia el punto de fuga hasta un punto lejano pero visible y quedarse alrededor de él durante el resto de ese tramo, cuya duración marcan los años. Allí SHALL mecerse: un eslalon suave a un lado y a otro, ladeándose hacia donde va, subiendo y bajando como si flotara, con acelerones en los que se acerca y se aleja un poco. Antes del disparo SHALL dejar de mecerse.

#### Scenario: Viaje
- **WHEN** el coche termina de cargar
- **THEN** las estrellas aceleran al máximo, el coche se aleja hasta un punto lejano en el que se sigue viendo y se mece allí en eslalon, flotando arriba y abajo, con algún acelerón

#### Scenario: Salto largo
- **WHEN** la pregunta cerró con 50 puntos
- **THEN** el coche sigue meciéndose alrededor de su punto lejano, visible, durante todo el tramo a toda velocidad, y deja de mecerse justo antes de dispararse al horizonte

### Requirement: Estela de luz de los escapes
Mientras el escenario va a toda velocidad, de cada escape SHALL salir una estela de luz que se aleja del punto de fuga, en la misma dirección que las estelas de las estrellas. La estela MUST NOT caer hacia abajo.

#### Scenario: Estela en el viaje
- **WHEN** el coche viaja a toda velocidad en su punto lejano
- **THEN** la estela de sus escapes sale hacia la cámara como las estrellas que pasan a su lado

### Requirement: Disparo al horizonte
Justo antes del destello, el coche SHALL salir disparado en línea recta hacia el punto de fuga del horizonte, haciéndose pequeño con perspectiva, y SHALL llegar a él, casi como un punto, a la vez que el destello.

#### Scenario: Disparo
- **WHEN** el salto llega al destello
- **THEN** en una fracción de segundo el coche cruza hasta el punto de fuga, cada vez más pequeño, y desaparece con el destello

### Requirement: Desaparición en el destello
En cada salto, el coche SHALL desaparecer en el instante del destello y MUST NOT volver a verse en el túnel.

#### Scenario: El destello
- **WHEN** un salto llega al destello
- **THEN** el coche deja de verse en ese instante y no vuelve a aparecer en el túnel

### Requirement: Vuelta por la carretera
Durante la frenada, el coche SHALL volver a entrar por abajo hasta su sitio en la autopista y SHALL frenar a la vez que las estrellas: rápido al principio, cada vez más lento, y parado cuando el escenario vuelve a crucero. Cada rueda SHALL dejar un surco de fuego que se apaga poco a poco después de que el coche se pare. El coche SHALL estar en su sitio antes de la lectura de la pregunta siguiente o de la llegada.

#### Scenario: Vuelta tras el destello
- **WHEN** el escenario empieza a frenar tras el destello
- **THEN** el coche entra deprisa desde abajo por la autopista y va frenando a la vez que las estrellas hasta pararse en su sitio de crucero, antes de que aparezca la lectura de la pregunta siguiente

#### Scenario: Fuego residual en el suelo
- **WHEN** el coche vuelve a entrar por abajo tras el destello
- **THEN** de cada rueda queda un surco de fuego hasta el borde inferior, que sigue ardiendo al pararse el coche y se apaga poco a poco hasta desaparecer

### Requirement: Temblor solo del fondo
El fondo (cielo, estrellas, autopista y coche) SHALL temblar con fuerza durante menos de un segundo en el destello de cada salto. El HUD, los textos y los botones MUST NOT moverse con el temblor.

#### Scenario: Temblor en el destello
- **WHEN** un salto llega al destello
- **THEN** el fondo tiembla y el temblor se apaga en menos de un segundo, mientras el año y los puntos del HUD se quedan quietos en su sitio

#### Scenario: Sin temblor fuera del salto
- **WHEN** el jugador está respondiendo una pregunta o navega por las demás pantallas
- **THEN** el fondo no tiembla

### Requirement: Vibración con el temblor
Con el temblor del destello, el sistema SHALL hacer vibrar el dispositivo, solo si el interruptor "Sonido" está activado. En los dispositivos que no admiten vibración, el temblor SHALL ocurrir igual, sin errores.

#### Scenario: Sonido activado
- **WHEN** "Sonido" está activado en un móvil que admite vibración y un salto llega al destello
- **THEN** el móvil vibra

#### Scenario: Sonido desactivado
- **WHEN** "Sonido" está desactivado y un salto llega al destello
- **THEN** el fondo tiembla y el móvil no vibra

#### Scenario: Dispositivo sin vibración
- **WHEN** el jugador viaja en un navegador que no admite vibración
- **THEN** el salto, el temblor y la pregunta siguiente siguen con normalidad

### Requirement: Sin viaje, sin reacción
Si la pregunta cerró sin respuestas aceptadas, el coche MUST NOT acelerar, despegar ni temblar al pasar a la pregunta siguiente.

#### Scenario: Pregunta sin respuestas
- **WHEN** la pregunta 1 cerró sin respuestas y el jugador pulsa "Siguiente tema"
- **THEN** el coche sigue circulando en crucero, sin estela, y el fondo no tiembla

### Requirement: Coche con movimiento reducido
Con `prefers-reduced-motion: reduce`, el coche SHALL verse aparcado en su sitio de la autopista, sin vibración ni estela, y MUST NOT despegar, desaparecer, temblar ni hacer vibrar el dispositivo.

#### Scenario: Viajar con movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y pulsa "Viajar" tras una pregunta de 25 puntos
- **THEN** el coche sigue quieto en su sitio, no hay temblor ni vibración y el HUD pasa al nuevo año sin animación
