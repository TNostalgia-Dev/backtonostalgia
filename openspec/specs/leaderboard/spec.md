# leaderboard Specification

## Purpose

Define las clasificaciones de jugadores de Back to Nostalgia: qué periodos hay, cómo se calcula la puntuación, cómo se ordenan los empates, qué filas se muestran y quién aparece en el ranking global.

## Requirements


### Requirement: Pantalla del ranking
El sistema SHALL ofrecer la pantalla `/ranking`, con el título "Ranking", enlazada desde el pie de página con el texto "Ranking". A un jugador con nombre en el ranking, la pantalla SHALL mostrarle el ranking global con cuatro pestañas de periodo: "Hoy", "Semana", "Mes" e "Histórico". Al abrirla SHALL estar seleccionada "Hoy".

#### Scenario: Abrir el ranking
- **WHEN** un jugador con nombre en el ranking pulsa "Ranking" en el pie de página
- **THEN** llega a `/ranking`, ve la tarjeta con el título "Ranking" y las pestañas "Hoy", "Semana", "Mes" e "Histórico", con "Hoy" seleccionada

#### Scenario: Cambiar de periodo
- **WHEN** el jugador con nombre pulsa la pestaña "Mes"
- **THEN** ve la clasificación del mes en curso y "Mes" queda seleccionada

#### Scenario: Enlace para todos
- **WHEN** cualquier persona, tenga identidad o nombre o no, mira el pie de página fuera del periodo de respuesta
- **THEN** ve el enlace "Ranking"

### Requirement: Periodos del ranking
Cada periodo SHALL agrupar las partidas por su día de juego (que empieza a las 09:00 de Madrid): "Hoy" es el día de juego actual; "Semana", de lunes a domingo, la que contiene el día actual; "Mes", el mes natural del día actual; "Histórico", todos los días. El sistema SHALL mostrar solo el periodo en curso y MUST NOT ofrecer periodos anteriores.

#### Scenario: Cambio de día
- **WHEN** son las 09:00 de Madrid y empieza un nuevo día de juego
- **THEN** la pestaña "Hoy" deja de contar las partidas del día anterior

#### Scenario: Partida del domingo jugada el lunes de madrugada
- **WHEN** un jugador termina a las 08:30 del lunes el reto del domingo
- **THEN** esa partida cuenta en la semana que termina ese domingo y no en la nueva

#### Scenario: Cambio de mes
- **WHEN** empieza el día de juego del 1 de un mes
- **THEN** la pestaña "Mes" solo cuenta las partidas desde ese día

### Requirement: Puntuación del ranking
La puntuación de un jugador en un periodo SHALL ser la suma de los puntos de sus partidas terminadas cuyo día de juego cae en ese periodo. Una partida sin terminar MUST NOT contar, para que el ranking nunca revele los puntos de una pregunta antes de su cierre. Un jugador sin partidas terminadas en el periodo MUST NOT aparecer en él.

#### Scenario: Suma de la semana
- **WHEN** un jugador terminó el lunes con 40 puntos, el martes con 25 y no jugó el resto de la semana
- **THEN** en "Semana" aparece con 65 puntos

#### Scenario: Partida a medias
- **WHEN** un jugador ha cerrado la primera pregunta de hoy con 12 puntos y sigue jugando la segunda
- **THEN** no aparece en "Hoy" hasta que termine la partida

#### Scenario: Sin partidas en el periodo
- **WHEN** un jugador con nombre no ha terminado ningún reto este mes
- **THEN** no aparece en "Mes"

### Requirement: Partidas abandonadas en el ranking
Una partida abandonada SHALL contar en el ranking cuando su plazo termine, aunque el jugador no vuelva a abrir el juego. Como mucho 30 minutos después del fin de su plazo, el sistema SHALL darla por terminada con los puntos de sus preguntas cerradas.

#### Scenario: Abandono tras dos preguntas
- **WHEN** un jugador cierra dos preguntas con 30 puntos en total, no inicia la tercera y no vuelve
- **THEN** a más tardar a las 09:45 del día siguiente aparece en el ranking de ese día con 30 puntos

### Requirement: Posiciones y empates
El ranking SHALL ordenar a los jugadores de más a menos puntos. Los jugadores con los mismos puntos SHALL compartir posición, y la siguiente posición SHALL saltar tantos puestos como jugadores empatados (1, 1, 3). Dentro de un empate, el orden SHALL ser alfabético por nombre.

#### Scenario: Empate en cabeza
- **WHEN** Lucía y David tienen 212 puntos y Marta 180
- **THEN** David y Lucía aparecen en la posición 1, en ese orden, y Marta en la 3

### Requirement: Filas visibles
Cada clasificación SHALL mostrar como mucho las 100 primeras filas, con posición, nombre y puntos, y el número total de jugadores clasificados. Si el jugador está clasificado, SHALL ver además su fila destacada con su posición, aunque esté fuera de las 100 primeras. Mientras carga, la pantalla SHALL mostrar un skeleton y, si falla, el error con "Reintentar".

#### Scenario: Jugador fuera del top 100
- **WHEN** el jugador está en la posición 347 de "Histórico"
- **THEN** ve las 100 primeras filas y, al final, su fila destacada con la posición 347 y sus puntos

#### Scenario: Jugador dentro del top 100
- **WHEN** el jugador está en la posición 12 de "Hoy"
- **THEN** su fila aparece destacada en su sitio y no se repite al final

#### Scenario: Nadie ha jugado aún
- **WHEN** el jugador abre "Hoy" y nadie con nombre ha terminado el reto de hoy
- **THEN** ve el texto "Aún no hay nadie en el ranking de hoy."

#### Scenario: Error de carga
- **WHEN** la carga del ranking falla
- **THEN** ve el mensaje de error y el botón "Reintentar", que repite la consulta

### Requirement: Solo jugadores con nombre en el ranking global
El ranking global SHALL incluir solo a los jugadores que tienen nombre en el ranking, con todo su historial de partidas terminadas, también las anteriores a ponerse el nombre. Un jugador sin nombre MUST NOT aparecer en él ni contar en el total de jugadores clasificados. El ranking global MUST NOT mostrar las respuestas de ningún jugador.

#### Scenario: Jugador sin nombre
- **WHEN** un jugador sin nombre termina el reto de hoy con 90 puntos
- **THEN** no aparece en el ranking global y el total de jugadores clasificados no cambia

#### Scenario: Ponerse nombre con historial
- **WHEN** un jugador que ha terminado 30 retos sin nombre se pone el nombre "Lucía"
- **THEN** aparece en "Histórico" como "Lucía" con la suma de esos 30 retos

#### Scenario: Quitarse el nombre
- **WHEN** un jugador clasificado se quita el nombre
- **THEN** deja de aparecer en todos los periodos del ranking global

#### Scenario: Nombre retirado por un administrador
- **WHEN** un administrador retira el nombre de un jugador clasificado
- **THEN** ese jugador deja de aparecer en todos los periodos del ranking global

### Requirement: Ranking sin nombre propio
Con identidad pero sin nombre, la pantalla `/ranking` MUST NOT mostrar la clasificación, las pestañas de periodo, el total de jugadores clasificados ni la posición propia. SHALL mostrar en su lugar una tarjeta con el texto "Ponte un nombre para ver el ranking." y el botón "Elegir nombre", que lleva a "Tu cuenta". El servidor MUST NOT devolver datos del ranking global a una sesión sin nombre, aunque se le pidan directamente.

#### Scenario: Invitación a ponerse nombre
- **WHEN** un jugador con identidad y sin nombre abre `/ranking`
- **THEN** ve la tarjeta "Ponte un nombre para ver el ranking." con el botón "Elegir nombre", y no ve ninguna fila, pestaña ni total de jugadores

#### Scenario: Ir a elegir nombre
- **WHEN** el jugador pulsa "Elegir nombre"
- **THEN** llega a `/cuenta`

#### Scenario: Ponerse nombre y volver
- **WHEN** el jugador se pone el nombre "Lucía" en "Tu cuenta" y vuelve a `/ranking`
- **THEN** ve las pestañas y la clasificación de "Hoy"

#### Scenario: Quitarse el nombre y volver
- **WHEN** un jugador con nombre se lo quita en "Tu cuenta" y vuelve a `/ranking`
- **THEN** ve solo la tarjeta "Ponte un nombre para ver el ranking."

#### Scenario: Pedir el ranking sin nombre por la API
- **WHEN** un jugador con sesión y sin nombre pide directamente el ranking global de cualquier periodo
- **THEN** la respuesta indica que no tiene nombre y no contiene ninguna fila, ni el total de jugadores clasificados, ni su posición

#### Scenario: Ranking de un grupo sin nombre global
- **WHEN** un miembro de "Curro" sin nombre en el ranking global abre la pantalla de "Curro"
- **THEN** ve el ranking del grupo como siempre

### Requirement: Ranking sin identidad
Sin identidad guardada en el navegador, `/ranking` MUST NOT crear una identidad ni consultar el servidor. SHALL mostrar en su lugar una tarjeta con el texto "Juega tu primer reto para ver el ranking." y el botón "Ir al reto de hoy", que lleva a la portada.

#### Scenario: Visita sin identidad
- **WHEN** una persona sin identidad guardada abre `/ranking`
- **THEN** ve la tarjeta "Juega tu primer reto para ver el ranking." con el botón "Ir al reto de hoy", y no se crea ninguna identidad

### Requirement: Ranking de un grupo
La pantalla de cada grupo SHALL mostrar su ranking con las mismas pestañas, periodos, puntuación, empates, filas visibles y estados de carga y error que el ranking global. Solo SHALL incluir a los miembros del grupo, con su nombre en el grupo, y con todo su historial de partidas terminadas, también las anteriores a entrar en el grupo. No hace falta tener nombre en el ranking global.

#### Scenario: Ranking de la semana del grupo
- **WHEN** en "Curro" el miembro "Jefazo" ha sumado 120 puntos esta semana y "Lucía" 95
- **THEN** en la pestaña "Semana" de "Curro" aparece "Jefazo" en la posición 1 y "Lucía" en la 2

#### Scenario: Miembro sin nombre global
- **WHEN** un miembro de "Curro" sin nombre en el ranking global termina el reto de hoy
- **THEN** aparece en "Hoy" de "Curro" con su nombre en el grupo, y no aparece en el ranking global

#### Scenario: Historial anterior al grupo
- **WHEN** un jugador con 30 retos terminados entra hoy en "Curro"
- **THEN** en "Histórico" de "Curro" aparece con la suma de esos 30 retos

#### Scenario: Antiguo miembro
- **WHEN** un jugador sale de "Curro" o es expulsado
- **THEN** deja de aparecer en todos los periodos del ranking de "Curro"
