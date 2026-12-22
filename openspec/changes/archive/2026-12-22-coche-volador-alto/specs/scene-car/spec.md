# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
