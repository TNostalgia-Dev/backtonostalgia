# daily-challenge Specification

## Purpose

Define el reto diario de Back to Nostalgia: qué preguntas se juegan cada día, cuándo cambian, cuántas veces puede jugar cada persona y cómo se controla el tiempo de cada pregunta.

## Requirements

### Requirement: Reto diario de tres preguntas
El sistema SHALL ofrecer cada día de juego exactamente 3 preguntas, en un orden fijo, idénticas para todos los jugadores.

#### Scenario: Dos jugadores el mismo día
- **WHEN** dos jugadores distintos abren el juego dentro del mismo día de juego
- **THEN** ambos reciben las mismas 3 preguntas en el mismo orden

### Requirement: Cambio de día a las 09:00 de Madrid
El día de juego SHALL empezar a las 09:00:00 en la zona horaria Europe/Madrid (teniendo en cuenta horario de verano) y durar hasta las 08:59:59 del día siguiente.

#### Scenario: Antes de las 09:00
- **WHEN** un jugador abre el juego el 12 de marzo a las 08:30 hora de Madrid
- **THEN** el reto que recibe es el del día de juego del 11 de marzo

#### Scenario: Después de las 09:00
- **WHEN** un jugador abre el juego el 12 de marzo a las 09:00 hora de Madrid
- **THEN** el reto que recibe es el del día de juego del 12 de marzo

### Requirement: Una partida por jugador y día
Cada jugador SHALL poder jugar el reto de un día de juego una sola vez. Al volver tras completarlo, el sistema SHALL ofrecerle ver sus resultados en lugar de permitir jugar de nuevo.

#### Scenario: Volver tras terminar
- **WHEN** un jugador que ya completó el reto de hoy abre el juego
- **THEN** la portada le ofrece "Ver tus resultados" en lugar de "Jugar", y desde ahí ve sus resultados de hoy y una cuenta atrás hasta el siguiente reto

#### Scenario: Intento de repetir desde otro dispositivo vinculado
- **WHEN** un jugador con email vinculado completa el reto en un dispositivo y lo abre en otro con la misma cuenta
- **THEN** el segundo dispositivo le ofrece "Ver tus resultados" y muestra los resultados ya obtenidos

### Requirement: Preguntas futuras ocultas
El sistema MUST NOT exponer el enunciado ni las respuestas de una pregunta antes de que el jugador la inicie dentro de su día de juego.

#### Scenario: Consulta anticipada
- **WHEN** un cliente intenta obtener las preguntas de un día de juego futuro o de una pregunta aún no iniciada
- **THEN** el sistema no devuelve su contenido

### Requirement: Fase de lectura
Al iniciar cada pregunta, el sistema SHALL mostrar el enunciado durante 3 segundos sin permitir escribir, y a continuación abrir el periodo de respuesta.

#### Scenario: Inicio de pregunta
- **WHEN** el jugador inicia una pregunta
- **THEN** ve el enunciado y una cuenta atrás de 3 s con el campo de respuesta deshabilitado, y después el campo se habilita

### Requirement: Periodo de respuesta de 60 segundos controlado por el servidor
El periodo de respuesta SHALL durar 60 segundos medidos por el servidor desde el fin de la fase de lectura. El servidor MUST rechazar respuestas recibidas tras el cierre, con un margen de tolerancia de red de hasta 2 segundos.

#### Scenario: Respuesta en tiempo
- **WHEN** el jugador envía una respuesta válida a los 59 s
- **THEN** la respuesta se acepta

#### Scenario: Respuesta fuera de tiempo
- **WHEN** llega al servidor una respuesta más de 62 s después de abrirse el periodo
- **THEN** la respuesta se rechaza y la pregunta queda cerrada

#### Scenario: Reloj del dispositivo manipulado
- **WHEN** el reloj local del dispositivo está adelantado o atrasado
- **THEN** el cierre de la pregunta se sigue determinando por la hora del servidor

### Requirement: Avance entre preguntas a ritmo del jugador
Tras el revelado de una pregunta, la siguiente SHALL empezar solo cuando el jugador pulse "Viajar" y termine el salto entre preguntas (o, si la pregunta cerró sin respuestas, cuando pulse "Siguiente tema").

#### Scenario: Pausa entre preguntas
- **WHEN** el jugador está en el revelado de la pregunta 1
- **THEN** la pregunta 2 no empieza hasta que pulse "Viajar", y su fase de lectura empieza al terminar el salto

### Requirement: Abandono y reanudación
Si el jugador abandona la página durante una pregunta, el tiempo SHALL seguir corriendo. Al volver, el sistema SHALL reanudar la partida en el punto correspondiente.

#### Scenario: Volver con tiempo restante
- **WHEN** el jugador cierra la app a los 20 s de una pregunta y vuelve a los 35 s
- **THEN** continúa en esa pregunta con 25 s restantes y conserva sus respuestas

#### Scenario: Volver con la pregunta caducada
- **WHEN** el jugador vuelve después de que la pregunta haya cerrado
- **THEN** ve el revelado de esa pregunta con las respuestas que dio antes de irse

### Requirement: Partida iniciada antes del cambio de día
Una partida iniciada antes de las 09:00 SHALL poder completarse hasta 15 minutos después del cambio de día; pasado ese margen, las preguntas no iniciadas quedan cerradas con 0 puntos.

#### Scenario: Terminar tras el cambio
- **WHEN** un jugador inicia el reto a las 08:58 y empieza la pregunta 3 a las 09:05
- **THEN** puede jugar la pregunta 3 del reto del día anterior y su resultado cuenta para ese día

### Requirement: Inicio de la partida desde la portada
La portada SHALL mostrar las reglas del reto. Mientras el reto de hoy no esté completado, la primera pantalla SHALL resumir "3 temas · 1 minuto por tema" y "cuanto más rara la respuesta, más atrás viajas". La sección "Cómo se juega" SHALL explicar también la fase de lectura de 3 segundos. Pulsar "Jugar" en la portada con el reto de hoy sin empezar SHALL iniciar la primera pregunta de inmediato, sin una pantalla intermedia de confirmación.

#### Scenario: Pulsar Jugar en la portada
- **WHEN** un jugador que aún no ha empezado el reto de hoy pulsa "Jugar" en la portada
- **THEN** empieza la fase de lectura de la pregunta 1 sin pasar por otra pantalla

#### Scenario: Reglas visibles antes de jugar
- **WHEN** un jugador que no ha completado el reto de hoy abre la portada
- **THEN** ve en la primera pantalla "3 temas · 1 minuto por tema" y "cuanto más rara la respuesta, más atrás viajas" y, al hacer scroll hasta "Cómo se juega", que tendrá 3 segundos para leer cada tema

#### Scenario: Sin lema con el reto completado
- **WHEN** un jugador que ya completó el reto de hoy abre la portada
- **THEN** no ve "3 temas · 1 minuto por tema" ni "cuanto más rara la respuesta, más atrás viajas" en la primera pantalla, y sigue viendo "Cómo se juega" al hacer scroll

### Requirement: El reloj solo arranca desde la portada
El sistema MUST NOT iniciar la primera pregunta del día si el jugador no ha pulsado "Jugar" en la portada. Si entra en la pantalla de juego de otra forma con el reto de hoy sin empezar, el sistema SHALL llevarlo a la portada. Los accesos a jugar desde otras pantallas SHALL llevar a la portada.

#### Scenario: Entrar en la pantalla de juego por la URL
- **WHEN** un jugador que aún no ha empezado el reto de hoy abre directamente la dirección de la pantalla de juego
- **THEN** se le lleva a la portada y la pregunta 1 no se inicia

#### Scenario: Jugar desde Resultados o Estadísticas
- **WHEN** un jugador pulsa "Jugar" en Estadísticas, o en Resultados cuando la cuenta atrás ha llegado a 0
- **THEN** llega a la portada

#### Scenario: Reanudar una partida a medias
- **WHEN** un jugador con una pregunta en curso o revelada abre directamente la pantalla de juego
- **THEN** continúa la partida en el punto correspondiente, sin pasar por la portada

### Requirement: Cuenta atrás en la portada tras completar el reto
Con el reto de hoy completado, la portada SHALL mostrar en su primera pantalla, en el sitio del lema y encima del coche, el texto "El próximo reto empieza en" y el tiempo que falta hasta el siguiente reto, actualizado cada segundo según la hora del servidor. El botón "Ver tus resultados" SHALL ir debajo del coche. Al llegar a 0, la portada SHALL volver a consultar el estado del día y mostrar la acción que corresponda.

#### Scenario: Ver la cuenta atrás tras completar el reto
- **WHEN** un jugador que ya completó el reto de hoy abre la portada
- **THEN** ve "El próximo reto empieza en" con el tiempo restante hasta el siguiente reto, en el mismo formato que en Resultados, encima del coche, y el botón "Ver tus resultados" debajo del coche

#### Scenario: Sin cuenta atrás en otros estados
- **WHEN** un jugador abre la portada con el reto de hoy sin empezar, a medias o en un día sin reto
- **THEN** no ve la cuenta atrás

#### Scenario: Llega la hora del siguiente reto
- **WHEN** un jugador tiene la portada abierta con el reto completado y la cuenta atrás llega a 0
- **THEN** la portada vuelve a consultar el estado del día y, si ya hay reto nuevo, ve el lema en lugar de la cuenta atrás y el botón "Jugar" en lugar de "Ver tus resultados"

#### Scenario: El servidor aún no ha abierto el reto nuevo
- **WHEN** la cuenta atrás llega a 0 y el servidor responde que el reto de hoy sigue completado
- **THEN** la portada sigue mostrando "Ver tus resultados" con la cuenta atrás que indique el servidor, y no repite la consulta de forma continua

### Requirement: Acción de la portada según el estado del día
La portada SHALL mostrar una única acción principal que corresponda al estado del reto de hoy para el jugador: "Jugar" si no lo ha empezado, "Seguir jugando" si tiene la partida a medias y "Ver tus resultados" si ya lo ha completado. Si hoy no hay reto, SHALL mostrar cuándo empieza el siguiente, sin acción para jugar. Sin identidad guardada en el navegador, SHALL mostrar "Jugar" sin consultar el estado del día.

#### Scenario: Reto sin empezar
- **WHEN** un jugador que aún no ha empezado el reto de hoy abre la portada
- **THEN** ve el botón "Jugar", y al pulsarlo empieza la fase de lectura de la pregunta 1

#### Scenario: Partida a medias
- **WHEN** un jugador con una pregunta en curso, o con una pregunta revelada y otras por jugar, abre la portada
- **THEN** ve el botón "Seguir jugando", y al pulsarlo continúa la partida en el punto correspondiente

#### Scenario: Reto completado
- **WHEN** un jugador que ya completó el reto de hoy abre la portada
- **THEN** ve el botón "Ver tus resultados", que lleva a sus resultados de hoy, y no ve el botón "Jugar"

#### Scenario: Sin reto hoy
- **WHEN** un jugador abre la portada un día sin reto
- **THEN** ve el aviso de que hoy no hay reto con la fecha y hora en que empieza el siguiente, y no ve ningún botón para jugar

#### Scenario: Primera visita
- **WHEN** una persona sin identidad guardada abre la portada
- **THEN** ve el botón "Jugar" sin esperar ninguna consulta al servidor, y al pulsarlo se crea su identidad y empieza la fase de lectura de la pregunta 1

#### Scenario: Primera visita un día sin reto
- **WHEN** una persona sin identidad guardada pulsa "Jugar" un día sin reto
- **THEN** se crea su identidad, vuelve a la portada y ve el aviso de que hoy no hay reto con la fecha y hora en que empieza el siguiente

### Requirement: Carga y error en la portada
Mientras la portada consulta el estado del día, SHALL mostrar un skeleton en lugar de la acción principal. Si la consulta o la sesión fallan, SHALL mostrar el error y un botón "Reintentar" que repite la consulta. La portada MUST NOT mostrar una acción principal hasta conocer el estado del día, salvo "Jugar" para quien no tiene identidad guardada.

#### Scenario: Consulta en curso
- **WHEN** un jugador abre la portada y el estado del día aún no ha llegado
- **THEN** ve las reglas del reto y un skeleton en el lugar de la acción, sin ningún botón "Jugar"

#### Scenario: Fallo de conexión
- **WHEN** la consulta del estado del día falla al abrir la portada
- **THEN** el jugador ve el mensaje de error y "Reintentar", y al pulsarlo y responder el servidor ve la acción que corresponde

### Requirement: La pantalla de juego solo muestra la partida
La pantalla de juego SHALL mostrar solo la partida en curso y sus errores. Si el jugador llega a ella con el reto de hoy completado o en un día sin reto, el sistema SHALL llevarlo a la portada sin mostrar ningún mensaje en la pantalla de juego.

#### Scenario: Entrar en la pantalla de juego con el reto completado
- **WHEN** un jugador que ya completó el reto de hoy abre directamente la dirección de la pantalla de juego
- **THEN** se le lleva a la portada, donde ve "Ver tus resultados"

#### Scenario: Entrar en la pantalla de juego sin reto hoy
- **WHEN** un jugador abre directamente la dirección de la pantalla de juego un día sin reto
- **THEN** se le lleva a la portada, donde ve cuándo empieza el siguiente reto

### Requirement: Primera pantalla de la portada
La primera pantalla de la portada SHALL ocupar al menos el alto de la ventana y mostrar solo el letrero, un texto según el estado del día (el lema de una frase o, con el reto completado, la cuenta atrás hasta el siguiente reto) y la acción principal que corresponda (o su skeleton, su error o el aviso de que hoy no hay reto). El resto de la información MUST quedar por debajo, visible al hacer scroll.

#### Scenario: Abrir la portada
- **WHEN** un jugador abre la portada en una ventana de 1280 × 800 px
- **THEN** ve el letrero, el lema y el botón "Jugar" sin hacer scroll, y no ve la escala de rarezas hasta hacer scroll

#### Scenario: Pantalla estrecha
- **WHEN** un jugador abre la portada en una pantalla de 360 × 640 px
- **THEN** el letrero, el lema y la acción principal caben en la primera pantalla, completos y sin desbordar

### Requirement: Distribución de la primera pantalla de la portada
La primera pantalla de la portada SHALL mostrar encima del coche del escenario, entre el letrero y el coche y más cerca del letrero, el texto que corresponda al estado del día (el lema, la cuenta atrás, el aviso de día sin reto o el mensaje de error), y debajo del coche la acción principal o, mientras carga, su skeleton. Debajo del coche MUST NOT ir ningún texto salvo los botones y el enlace "Cómo se juega".

#### Scenario: Botón debajo del coche
- **WHEN** un jugador abre la portada en una ventana de 390 × 844 px o de 1440 × 900 px
- **THEN** el botón de la acción principal empieza por debajo del borde inferior del coche, sin solaparse con él, y el lema queda por encima del coche

#### Scenario: Sin reto hoy
- **WHEN** un jugador abre la portada un día sin reto
- **THEN** ve el aviso de que hoy no hay reto encima del coche y no hay ningún botón debajo del coche

#### Scenario: Error al cargar
- **WHEN** la consulta del estado del día falla al abrir la portada
- **THEN** el mensaje de error se ve encima del coche y "Reintentar" debajo del coche

### Requirement: Acción de la portada siempre en el mismo sitio
La acción principal de la portada SHALL empezar a la misma altura en todos los estados del día, justo debajo del coche y sin taparlo. Cuando el alto de la ventana no deja sitio a "Cómo se juega" debajo del botón, el enlace SHALL pasar por debajo del pliegue y el botón MUST NOT moverse.

#### Scenario: Mismo sitio en todos los estados
- **WHEN** un jugador ve la portada con el reto sin empezar y otro, con la misma ventana, la ve con el reto completado
- **THEN** "Jugar" y "Ver tus resultados" empiezan a la misma altura

#### Scenario: Pantalla baja
- **WHEN** un jugador abre la portada en una ventana de 375 × 667 px
- **THEN** el botón de la acción principal sigue empezando debajo del coche, sin solaparse con él, y "Cómo se juega" se ve debajo del botón o al hacer scroll, sin taparlo

### Requirement: Información de la portada al hacer scroll
Debajo de la primera pantalla, la portada SHALL mostrar tres secciones: "Cómo se juega", con las reglas del reto; la escala de rarezas, con los cinco niveles y sus puntos; y el viaje en el tiempo, que explica que cada punto es un año atrás hasta el año mínimo del viaje.

#### Scenario: Hacer scroll en la portada
- **WHEN** el jugador hace scroll bajo la primera pantalla
- **THEN** ve "Cómo se juega", los niveles "Lo de siempre" (1), "De ayer" (2), "Retro" (3), "Vintage" (5) y "Reliquia" (10), y que cada punto le lleva un año atrás, como mucho hasta 1800

### Requirement: La interfaz habla de temas
Todo texto que el jugador ve u oye con un lector de pantalla SHALL llamar "tema" a cada una de las 3 preguntas del reto, en singular y en plural, y MUST NOT usar la palabra "pregunta". Esto incluye la portada, los botones, el campo de respuesta, las etiquetas accesibles, los mensajes de error y la política de privacidad.

#### Scenario: Leer el tema
- **WHEN** empieza la fase de lectura de un tema
- **THEN** el campo de respuesta, deshabilitado, muestra "Lee el tema…"

#### Scenario: Marcas del HUD con lector de pantalla
- **WHEN** un lector de pantalla recorre el HUD con el primer tema cerrado en nivel Retro
- **THEN** anuncia la lista "Temas" y su primera marca como "Tema 1: Retro"

#### Scenario: Ninguna "pregunta" a la vista
- **WHEN** el jugador recorre la portada, una partida completa, los resultados y la política de privacidad
- **THEN** no ve ni oye la palabra "pregunta" en ningún texto ni etiqueta accesible

### Requirement: "Cómo se juega" explica los temas
La sección "Cómo se juega" de la portada SHALL explicar que cada día hay 3 temas y que en cada uno hay 1 minuto para escribir todo lo que se te ocurra que encaje.

#### Scenario: Explicación en la portada
- **WHEN** un jugador hace scroll hasta "Cómo se juega"
- **THEN** lee que cada día hay 3 temas, con 3 segundos para leer cada uno y 1 minuto para escribir todo lo que se le ocurra que encaje
