# scene-car Specification

## Purpose

Define el coche que circula por la autopista de neón del escenario y cómo protagoniza el viaje en el tiempo: acelera o despega en cada salto según los años que se retroceden, con el temblor del fondo y la vibración que lo acompañan.

## Requirements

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

### Requirement: Vuelo con propulsores al pulsar el coche
Al pulsarlo en crucero, fuera de cualquier elemento interactivo, el coche SHALL hacer un vuelo de unos 2,6 s:
1. sube recto, 0,17 del alto de la ventana, y en el último tramo da una vuelta de 360° en el plano de la pantalla, en un sentido al azar, que acaba arriba;
2. arriba se para un instante y cae cada vez más deprisa; casi en el suelo frena y aterriza con un traqueteo corto.

MUST NOT quedarse sostenido en el aire, moverse en horizontal ni cambiar de tamaño, y el fondo MUST NOT temblar.

#### Scenario: Vuelo en la portada
- **WHEN** el jugador pulsa sobre el coche en la portada, fuera del botón "Jugar"
- **THEN** el coche sube recto con chorros azul pálido y vapor blanco debajo, da una vuelta completa sobre sí mismo mientras acaba de subir, cae desde arriba cada vez más deprisa, frena justo antes del suelo y traquetea al tocarlo, en unos 2,6 s

#### Scenario: Altura del vuelo
- **WHEN** el jugador pulsa sobre el coche con la ventana a 900 px de alto
- **THEN** en lo más alto el coche está unos 153 px por encima de su sitio de crucero

#### Scenario: Velocidad del vuelo
- **WHEN** el coche vuela tras pulsarlo
- **THEN** en la subida recorre más altura en sus primeros 150 ms que en cualquier tramo igual posterior, y en la bajada, hasta que frena, cada tramo de 100 ms recorre más que el anterior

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
El coche SHALL mostrar chorros de hidrógeno hacia abajo solo al principio de la subida y en el tramo final de la bajada, y ninguno mientras cae. Al girar SHALL tener solo dos: al empezar, bajo la rueda contraria al giro, hacia abajo, y sobre el escape del lado del giro, hacia arriba; al acabar, los opuestos, que lo frenan. MUST NOT tener chorros laterales. Cada chorro SHALL verse como una llama azul pálida, casi invisible, con vapor blanco. Al aterrizar, los chorros SHALL apagarse.

#### Scenario: Chorros en el vuelo
- **WHEN** el coche sube tras pulsarlo
- **THEN** al despegar se ven debajo una llama azul pálida y vapor blanco, que se apagan antes de que llegue a la mitad de la subida, y al aterrizar ya no sale ninguno

#### Scenario: Chorros en la bajada
- **WHEN** el coche cae desde lo más alto
- **THEN** no sale ningún chorro hasta que le queda menos de la mitad de la bajada, y entonces salen los dos de abajo mientras frena hasta el suelo

#### Scenario: Chorros en el giro
- **WHEN** el coche gira hacia la derecha
- **THEN** al empezar la vuelta solo salen dos chorros: uno hacia abajo bajo la rueda izquierda y otro hacia arriba desde lo alto del escape derecho (girando hacia la izquierda, al revés); a media vuelta, ninguno; y en el último cuarto, para frenarlo, uno hacia abajo bajo la rueda derecha y otro hacia arriba desde lo alto del escape izquierdo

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

### Requirement: Vuelo por debajo del texto de la portada
En la portada, el coche en vuelo, también mientras gira en lo más alto, MUST NOT pasar por detrás del texto que hay encima de él (el lema, la cuenta atrás del próximo reto o el aviso del día), en ningún tamaño de ventana.

#### Scenario: Sin tapar el lema
- **WHEN** el jugador pulsa sobre el coche en la portada con el lema encima, en una ventana de escritorio (1440 × 900 o 1366 × 768) o en un móvil en vertical
- **THEN** en lo más alto, con el giro incluido, el coche queda por debajo del lema

#### Scenario: Sin tapar la cuenta atrás
- **WHEN** el jugador, con el reto de hoy completado, pulsa sobre el coche en la portada con la cuenta atrás del próximo reto encima
- **THEN** en lo más alto, con el giro incluido, el coche queda por debajo de la cuenta atrás

### Requirement: Vapor a ras del suelo
El suelo del coche es la línea de sus ruedas en reposo. El vapor de los chorros que llega al suelo SHALL abrirse hacia los lados a lo largo de él, y ni el vapor ni las llamas de los chorros MUST verse por debajo de esa línea.

#### Scenario: Vapor al despegar
- **WHEN** el coche despega desde la carretera
- **THEN** el vapor de los chorros llega al suelo y se abre hacia los dos lados a lo largo de él, y no se ve vapor ni llama por debajo de la línea de las ruedas

#### Scenario: Vapor al aterrizar
- **WHEN** el coche frena casi en el suelo y aterriza
- **THEN** el vapor se extiende a los lados a ras del suelo y nada de él queda por debajo de la línea de las ruedas
