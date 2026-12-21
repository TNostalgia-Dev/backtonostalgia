## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Acelerón en un salto corto
**Reason**: ya no hay saltos cortos distintos: todos despegan, cargan y se disparan.
**Migration**: el arranque por la carretera, con su estela y las líneas de las ruedas, pasa a "Arranque por la carretera", común a todos los saltos.

### Requirement: Desaparición en el destello y vuelta por la carretera
**Reason**: deja de distinguir saltos cortos y largos, y la vuelta pasa a frenar a la vez que las estrellas.
**Migration**: ver "Desaparición en el destello" y "Vuelta por la carretera".

### Requirement: Vuelo en un salto largo
**Reason**: el vuelo al azar alrededor del centro se sustituye por la carga a un lado, el viaje en el punto lejano y el disparo al horizonte.
**Migration**: ver "Despegue en J", "Carga del salto", "Viaje a toda velocidad", "Estela de luz de los escapes" y "Disparo al horizonte".
