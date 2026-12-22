# game-stage Specification

## Purpose

Define el escenario de la partida en `/jugar`: lo que el jugador ve mientras lee y responde, cómo se revela cada pregunta como un cielo de estrellas y cómo el salto entre preguntas convierte los puntos en un viaje atrás en el tiempo.

## Requirements

### Requirement: Pantalla de juego sin letrero ni pie
En `/jugar`, en cualquier fase de la partida, la pantalla MUST NOT mostrar el letrero de neón ni el pie de página. Los controles de audio SHALL seguir arriba a la derecha.

#### Scenario: Durante una pregunta
- **WHEN** el jugador está respondiendo una pregunta
- **THEN** no ve el letrero "Back to Nostalgia" ni los enlaces "Estadísticas", "Tu cuenta" y "Privacidad", y sí ve el interruptor "Sonido"

#### Scenario: Volver a la portada
- **WHEN** el jugador sale de `/jugar` a la portada
- **THEN** vuelve a ver el letrero y el pie de página

### Requirement: HUD de la partida
Durante la partida, la parte superior de la pantalla SHALL mostrar un HUD con el año alcanzado, una marca por cada una de las 3 preguntas y los puntos acumulados. El año SHALL ser el año del día de juego menos los puntos de las preguntas cuyo salto ya se ha hecho, sin bajar del año mínimo del viaje.

#### Scenario: Inicio del reto
- **WHEN** el jugador empieza la pregunta 1 de un reto de 2026
- **THEN** el HUD muestra el año 2026, 0 puntos y la primera marca como pregunta en curso

#### Scenario: Tras el primer salto
- **WHEN** la pregunta 1 cerró con 14 puntos y el jugador ha hecho su salto
- **THEN** el HUD muestra 2012, 14 puntos, la primera marca con el color del mejor nivel conseguido y la segunda como pregunta en curso

#### Scenario: Pregunta sin aciertos
- **WHEN** una pregunta cierra sin respuestas aceptadas
- **THEN** su marca en el HUD se ve apagada

#### Scenario: Límite del viaje
- **WHEN** los puntos acumulados llevarían el año por debajo de 1800
- **THEN** el HUD muestra 1800

### Requirement: Aviso de lectura
Durante la fase de lectura, la pantalla SHALL mostrar la tarjeta del enunciado con el texto "Empieza en" debajo, y en el centro, en grande, los segundos que faltan para que empiece el reloj: cada número SHALL apagarse antes de que salga el siguiente, y al empezar el reloj SHALL salir "¡YA!". El campo de respuesta MUST estar deshabilitado.

#### Scenario: Lectura de la pregunta
- **WHEN** empieza una pregunta
- **THEN** el jugador ve el enunciado como encabezado, "Empieza en" debajo de la tarjeta y un 3 grande en el centro, que se apaga y deja paso al 2, al 1 y a "¡YA!" al empezar el reloj, con el campo "Tu respuesta" deshabilitado

### Requirement: Dock de respuesta
Durante el periodo de respuesta, la pantalla SHALL mostrar abajo un dock de una sola fila con un anillo con los segundos que quedan, el campo "Tu respuesta" y el botón de enviar, y debajo una barra que se vacía con el tiempo. El enunciado MUST seguir visible encima del dock. Con el teclado en pantalla abierto, la pantalla de juego SHALL ocupar justo la parte visible, con el dock pegado encima del teclado desde el primer foco y sin que el jugador tenga que desplazar la pantalla.

#### Scenario: Responder en escritorio
- **WHEN** acaba la lectura en una ventana de 1280 px de ancho
- **THEN** el jugador ve en una fila el anillo con 60, el campo con el foco y el botón de enviar, y la barra de tiempo llena

#### Scenario: Teclado abierto en el móvil
- **WHEN** el jugador responde en una pantalla de 360 × 640 px con el teclado en pantalla abierto
- **THEN** el enunciado y el dock siguen visibles a la vez, sin solaparse

#### Scenario: Primer foco con el navegador desplazando la vista
- **WHEN** el jugador toca por primera vez el campo "Tu respuesta" y el navegador, al abrir el teclado, desplaza la parte visible de la página
- **THEN** la pantalla de juego sigue a la parte visible: el HUD queda arriba y el dock justo encima del teclado, sin hueco vacío debajo

### Requirement: Últimos segundos
En los últimos 10 segundos del periodo de respuesta, el anillo, el borde del campo y la barra de tiempo SHALL cambiar a rojo y los bordes de la pantalla SHALL teñirse de rojo.

#### Scenario: Quedan 10 segundos
- **WHEN** quedan 10 segundos para el cierre
- **THEN** el anillo, el borde del campo y la barra se ven en rojo y los bordes de la pantalla se tiñen de rojo

### Requirement: Respuesta aceptada sin rareza
Al aceptarse una respuesta, la palabra enviada SHALL salir del campo hacia el horizonte y desvanecerse, y el contador de respuestas de la pregunta SHALL aumentar en uno. El sistema MUST NOT mostrar su rareza ni sus puntos.

#### Scenario: Enviar una respuesta válida
- **WHEN** el jugador envía "cartera" y se acepta
- **THEN** la palabra se aleja hacia el horizonte, el contador pasa de 2 a 3 y no aparece ningún nivel ni puntuación

### Requirement: Revelado como estrellas
Al cerrarse la pregunta, cada respuesta aceptada SHALL encenderse en el cielo, por encima del horizonte de la autopista, como una estrella con su texto, sin etiqueta de nivel ni de puntos. El tamaño, el brillo y el color SHALL crecer con la rareza. Las estrellas SHALL encenderse de menos a más puntos, con una pausa antes de la de más puntos, y la secuencia MUST NOT durar más de 6 segundos.

#### Scenario: Varias respuestas
- **WHEN** se cierra la pregunta con "Pizza" (Lo de siempre), "Walkman" (Retro) y "Peseta" (Reliquia)
- **THEN** se encienden en ese orden, "Peseta" tras una pausa y como la estrella más grande y dorada; cada una muestra solo su texto, ninguna queda sobre la autopista y ningún texto se sale de la pantalla

#### Scenario: Muchas respuestas
- **WHEN** se cierra la pregunta con 15 respuestas aceptadas
- **THEN** todas las estrellas están encendidas antes de 6 segundos desde el cierre

### Requirement: Titular del revelado
Cuando todas las estrellas están encendidas, el sistema SHALL mostrar si encontró la Reliquia o cuál era, y el botón "Viajar", que ocupa todo el ancho en móvil y el ancho del dock en pantallas grandes. El titular con el nombre del mejor nivel conseguido, los puntos de la pregunta y los años que retrocede ("+14 puntos · 14 años atrás") MUST NOT verse en pantalla: lo cuentan las estrellas y el HUD al saltar. Solo SHALL estar disponible para las tecnologías de asistencia.

#### Scenario: Reliquia encontrada
- **WHEN** el jugador dio la Reliquia de la pregunta
- **THEN** se ve "¡Encontraste la Reliquia!", y el titular, solo para el lector de pantalla, dice "Reliquia" y "+14 puntos · 14 años atrás"

#### Scenario: Reliquia no encontrada
- **WHEN** el jugador no dio la Reliquia "Bermellón"
- **THEN** se ve "La Reliquia era Bermellón"

#### Scenario: Sin respuestas
- **WHEN** la pregunta cierra sin respuestas aceptadas
- **THEN** no se enciende ninguna estrella, se ve cuál era la Reliquia y el botón "Viajar", y el titular, solo para el lector de pantalla, indica que no ha viajado y 0 puntos

### Requirement: Revelado accesible
El revelado SHALL ofrecer a las tecnologías de asistencia la lista de respuestas de la pregunta con su nivel y sus puntos, y el titular, sin depender de la animación.

#### Scenario: Lector de pantalla en el revelado
- **WHEN** un lector de pantalla recorre el revelado
- **THEN** encuentra una lista con cada respuesta, su nivel y sus puntos, y el titular con los puntos de la pregunta

### Requirement: Completar el revelado al momento
Mientras las estrellas se encienden, pulsar o tocar la pantalla, o pulsar Enter o Espacio, SHALL encender todas las que faltan y mostrar el titular de inmediato.

#### Scenario: Pulsar durante el revelado
- **WHEN** se están encendiendo las estrellas y el jugador pulsa Enter
- **THEN** todas las estrellas quedan encendidas y aparecen el titular y el botón "Viajar"

### Requirement: Retirada antes del salto
Al pulsar "Viajar", las estrellas de las respuestas SHALL retirarse de una en una, en el orden en que se encendieron, en no más de 1,2 segundos, y solo entonces SHALL empezar el salto.

#### Scenario: Retirada de las respuestas
- **WHEN** la pregunta cerró con 3 respuestas y el jugador pulsa "Viajar"
- **THEN** las 3 estrellas se apagan una tras otra, la mejor la última, y después empieza el salto

### Requirement: Salto en una sola secuencia
En el salto, las estrellas SHALL estirarse en estelas, la autopista SHALL acelerar y el año del HUD SHALL descontar los puntos. Todos los saltos SHALL seguir la misma secuencia: acelerar desde lento, mantener la velocidad mientras el coche carga y pasar a toda velocidad, momento en que la autopista deja paso a las estelas del túnel. Después SHALL acabar en un destello y frenar poco a poco. La siguiente lectura MUST NOT empezar antes de que termine.

#### Scenario: Viajar tras la pregunta 1
- **WHEN** la pregunta 1 cerró con 14 puntos en un reto de 2026 y el jugador pulsa "Viajar"
- **THEN** ve retirarse las estrellas de sus respuestas; después las estelas y la autopista aceleran, el escenario pasa a toda velocidad y acaba en un destello mientras el año pasa de 2026 a 2012; tras frenar empieza la lectura de la pregunta 2 con sus 3 segundos completos

#### Scenario: Todo salto entra en el túnel
- **WHEN** la pregunta cerró con 5 puntos y el jugador pulsa "Viajar"
- **THEN** a toda velocidad la autopista se apaga y las estelas llenan también la parte baja de la pantalla, y el salto acaba en un destello

### Requirement: Duración del salto
El tramo a toda velocidad SHALL durar más cuantos más años se retroceden, de modo que el salto dura de 3,4 a 6,7 segundos desde que empieza hasta el destello.

#### Scenario: Salto de 14 años
- **WHEN** la pregunta cerró con 14 puntos y el jugador pulsa "Viajar"
- **THEN** el destello llega unos 3,7 segundos después de empezar el salto

#### Scenario: Duración máxima
- **WHEN** la pregunta cerró con 60 puntos y el jugador pulsa "Viajar"
- **THEN** el destello llega como mucho 6,7 segundos después de empezar el salto

### Requirement: Pregunta sin respuestas, sin viaje
Si la pregunta cerró sin respuestas aceptadas, el botón SHALL decir "Siguiente tema" (o "Ver resultados" tras la tercera) en lugar de "Viajar". Al pulsarlo MUST NOT hacerse el salto: la siguiente pregunta empieza al momento.

#### Scenario: Sin respuestas, sin viaje
- **WHEN** la pregunta 1 cerró sin respuestas aceptadas
- **THEN** el revelado ofrece "Siguiente tema" en lugar de "Viajar"; al pulsarlo no hay estelas ni aceleración, el año del HUD no cambia y empieza la lectura de la pregunta 2

### Requirement: Reanudación del escenario
Al volver a `/jugar` con la partida a medias, el HUD SHALL mostrar el año, los puntos y las marcas de las preguntas ya cerradas cuyo salto corresponde. Si la pregunta en curso ya está cerrada, el sistema SHALL mostrar su revelado con las estrellas encendidas y el año aún sin descontar sus puntos.

#### Scenario: Recargar durante la pregunta 2
- **WHEN** la pregunta 1 cerró con 14 puntos, el jugador está en la pregunta 2 de un reto de 2026 y recarga la página
- **THEN** el HUD muestra 2012, 14 puntos y la primera marca coloreada

#### Scenario: Recargar en el revelado de la pregunta 2
- **WHEN** la pregunta 2 está cerrada con 9 puntos, tras 14 en la pregunta 1, y el jugador recarga la página
- **THEN** ve las estrellas de la pregunta 2 encendidas, su titular y "Viajar", y el HUD muestra 2012

### Requirement: Escenario con movimiento reducido
Con `prefers-reduced-motion: reduce`, el sistema MUST NOT mostrar estelas, aceleración de la autopista, vuelo de palabras ni temblores. Las estrellas del revelado SHALL aparecer ya encendidas con el titular, y el año del HUD SHALL cambiar sin animación al pulsar "Viajar".

#### Scenario: Revelado con movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y se cierra una pregunta
- **THEN** ve todas las estrellas encendidas, el titular y "Viajar" a la vez

#### Scenario: Viajar con movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y pulsa "Viajar" tras la pregunta 1 con 14 puntos
- **THEN** el HUD pasa a 2012 sin animación y empieza la lectura de la pregunta 2
