## MODIFIED Requirements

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
