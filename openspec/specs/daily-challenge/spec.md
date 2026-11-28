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
Cada jugador SHALL poder jugar el reto de un día de juego una sola vez. Al volver tras completarlo, el sistema SHALL mostrar sus resultados en lugar de permitir jugar de nuevo.

#### Scenario: Volver tras terminar
- **WHEN** un jugador que ya completó el reto de hoy abre el juego
- **THEN** ve la pantalla de resultados de hoy y una cuenta atrás hasta el siguiente reto

#### Scenario: Intento de repetir desde otro dispositivo vinculado
- **WHEN** un jugador con email vinculado completa el reto en un dispositivo y lo abre en otro con la misma cuenta
- **THEN** el segundo dispositivo muestra los resultados ya obtenidos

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

### Requirement: Terminar una pregunta antes de tiempo
El jugador SHALL poder terminar la pregunta en curso antes de que se agoten los 60 s.

#### Scenario: Terminar antes
- **WHEN** el jugador pulsa "Terminar" a los 40 s
- **THEN** la pregunta se cierra y se revelan los resultados de esa pregunta

### Requirement: Avance entre preguntas a ritmo del jugador
Tras el revelado de una pregunta, la siguiente SHALL empezar solo cuando el jugador lo indique.

#### Scenario: Pausa entre preguntas
- **WHEN** el jugador está en el revelado de la pregunta 1
- **THEN** la pregunta 2 no empieza hasta que pulse "Siguiente"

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
