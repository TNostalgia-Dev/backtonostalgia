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

### Requirement: Acelerón en un salto corto
En un salto que no acaba en destello, el coche SHALL acelerar por la autopista con una estela de neón detrás y una estela fina que sale de cada rueda, MUST NOT despegar de la carretera y, al volver el escenario a crucero, el fondo SHALL temblar un poco.

#### Scenario: Viajar con 5 puntos
- **WHEN** la pregunta cerró con 5 puntos y el jugador pulsa "Viajar"
- **THEN** el coche sigue en la autopista con una estela detrás y una línea fina desde cada rueda mientras el escenario acelera, y al frenar hasta crucero el fondo tiembla brevemente

#### Scenario: Sin estela de las ruedas al volar
- **WHEN** el salto acaba en destello
- **THEN** las estelas de las ruedas no se ven ni con el coche volando ni mientras vuelve a entrar por abajo

### Requirement: Vuelo en un salto largo
En un salto que acaba en destello, el coche SHALL despegar mientras el escenario acelera, colocarse aproximadamente en el centro de la pantalla y moverse allí sin parar hasta el destello, a velocidad constante, siempre en curvas al azar y suaves, sin tramos rectos ni un ritmo que se repita, inclinándose hacia el lado al que va y haciéndose cada vez más pequeño, como si se alejara.

#### Scenario: Viajar con 25 puntos
- **WHEN** la pregunta cerró con 25 puntos y el jugador pulsa "Viajar"
- **THEN** mientras la autopista se apaga, el coche se levanta de la carretera hasta el centro de la pantalla y allí serpentea en curvas al azar alrededor del centro, siempre a la misma velocidad, inclinado hacia el lado al que va y cada vez más pequeño, con los escapes (los bloques de encima de los pilotos) encendidos y una estela de luz continua que sigue su recorrido, sin partículas que caigan como polvo

### Requirement: Desaparición en el destello y vuelta por la carretera
En un salto largo, el coche SHALL desaparecer en el instante del destello y, durante la frenada, SHALL volver a entrar por el borde inferior de la pantalla hasta su sitio en la autopista, dejando en el suelo un surco de fuego por rueda que SHALL apagarse poco a poco en unos segundos después de que el coche llegue a su sitio. El coche SHALL estar en su sitio antes de que empiece la lectura de la pregunta siguiente o la llegada.

#### Scenario: El destello
- **WHEN** un salto de 25 puntos llega al destello
- **THEN** el coche deja de verse en ese instante y no vuelve a aparecer en el centro de la pantalla

#### Scenario: Vuelta tras el destello
- **WHEN** el escenario empieza a frenar tras el destello
- **THEN** el coche entra desde abajo por la autopista y se para en su sitio de crucero antes de que aparezca la lectura de la pregunta siguiente

#### Scenario: Fuego residual en el suelo
- **WHEN** el coche vuelve a entrar por abajo tras el destello
- **THEN** de cada rueda queda un surco de fuego hasta el borde inferior, que sigue ardiendo al pararse el coche y se apaga poco a poco hasta desaparecer

#### Scenario: Sin fuego en un salto corto
- **WHEN** el salto no acaba en destello
- **THEN** no aparece fuego en el suelo

### Requirement: Temblor solo del fondo
El fondo (cielo, estrellas, autopista y coche) SHALL temblar con fuerza durante menos de un segundo en el destello de un salto largo, y un poco, durante menos de medio segundo, al acabar un salto corto. El HUD, los textos y los botones MUST NOT moverse con el temblor.

#### Scenario: Temblor en el destello
- **WHEN** un salto de 25 puntos llega al destello
- **THEN** el fondo tiembla y el temblor se apaga en menos de un segundo, mientras el año y los puntos del HUD se quedan quietos en su sitio

#### Scenario: Sin temblor fuera del salto
- **WHEN** el jugador está respondiendo una pregunta o navega por las demás pantallas
- **THEN** el fondo no tiembla

### Requirement: Vibración con el temblor
Con cada temblor, el sistema SHALL hacer vibrar el dispositivo, más largo en el destello que al acabar un salto corto, solo si el interruptor "Sonido" está activado. En los dispositivos que no admiten vibración, el temblor SHALL ocurrir igual, sin errores.

#### Scenario: Sonido activado
- **WHEN** "Sonido" está activado en un móvil que admite vibración y un salto de 25 puntos llega al destello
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
- **WHEN** la pregunta 1 cerró sin respuestas y el jugador pulsa "Siguiente pregunta"
- **THEN** el coche sigue circulando en crucero, sin estela, y el fondo no tiembla

### Requirement: Coche con movimiento reducido
Con `prefers-reduced-motion: reduce`, el coche SHALL verse aparcado en su sitio de la autopista, sin vibración ni estela, y MUST NOT despegar, desaparecer, temblar ni hacer vibrar el dispositivo.

#### Scenario: Viajar con movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y pulsa "Viajar" tras una pregunta de 25 puntos
- **THEN** el coche sigue quieto en su sitio, no hay temblor ni vibración y el HUD pasa al nuevo año sin animación
