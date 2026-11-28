# loading-states Specification

## Purpose

Define cómo se presenta la espera mientras una pantalla obtiene sus datos: un skeleton con la forma de la pantalla que va a aparecer, anunciado de forma accesible y sin movimiento cuando el jugador lo pide.

## Requirements

### Requirement: Skeleton con la forma de la pantalla

Mientras una pantalla espera sus datos, el sistema SHALL mostrar un skeleton con la estructura de su vista habitual (paneles, títulos de sección, filas y bloques) en lugar de un texto de carga suelto. El sistema MUST NOT mostrar el texto «Cargando…» de forma visible.

#### Scenario: Carga de Estadísticas

- **WHEN** el jugador abre `/estadisticas` y sus estadísticas aún no han llegado
- **THEN** ve un panel con seis casillas de estadística en dos columnas y un panel con cinco filas de rareza, todo en forma de bloques de skeleton

#### Scenario: Carga de Resultados

- **WHEN** el jugador abre `/resultados` y sus resultados aún no han llegado
- **THEN** ve el panel principal del año de destino, el panel del desglose con cinco preguntas y el panel de la cuenta atrás, en forma de bloques de skeleton

#### Scenario: Carga de Cuenta

- **WHEN** el jugador abre `/cuenta` y su sesión aún se está recuperando
- **THEN** ve los paneles de identidad y de vinculación de email en forma de bloques de skeleton

#### Scenario: Llegan datos que no coinciden con el skeleton

- **WHEN** el skeleton de una pantalla está visible y los datos llegan con otra forma (por ejemplo, Estadísticas sin ningún reto jugado)
- **THEN** el skeleton se sustituye por la vista que corresponde a esos datos

### Requirement: Esperas de la pantalla Jugar

La pantalla Jugar SHALL mostrar el skeleton de la pantalla de pregunta mientras espera el reto del día o la primera pregunta.

#### Scenario: Arranque desde la portada

- **WHEN** el jugador pulsa «Jugar» en la portada y la primera pregunta aún no ha llegado
- **THEN** ve un panel con forma de pregunta (contador, enunciado, campo de respuesta y botón) en forma de bloques de skeleton

### Requirement: Título durante la carga

Mientras se muestra el skeleton, la página SHALL mantener su título genérico de ruta en la pestaña y para las tecnologías de asistencia. En Resultados y Jugar el título MUST NOT verse en pantalla hasta que lleguen los datos.

#### Scenario: Título de Resultados mientras carga

- **WHEN** el skeleton de `/resultados` está visible
- **THEN** no se ve ningún título en pantalla, la pestaña y el encabezado accesible dicen «Resultados», y el título visible «Reto #N» aparece cuando llegan los resultados

### Requirement: Anuncio accesible de la carga

Mientras se muestra un skeleton, el sistema SHALL exponer un estado (`role="status"`) con el texto «Cargando…» para los lectores de pantalla. Los bloques del skeleton MUST quedar ocultos para las tecnologías de asistencia.

#### Scenario: Lector de pantalla durante la carga

- **WHEN** una pantalla muestra su skeleton
- **THEN** las tecnologías de asistencia encuentran un único estado con el texto «Cargando…» y no ven ninguno de los bloques del skeleton

### Requirement: Skeleton sin movimiento con movimiento reducido

El skeleton SHALL animarse con un pulso suave solo cuando el jugador no ha pedido reducir el movimiento. Con `prefers-reduced-motion: reduce` MUST quedarse quieto.

#### Scenario: Movimiento reducido activado

- **WHEN** el sistema operativo del jugador tiene activado `prefers-reduced-motion: reduce` y se muestra un skeleton
- **THEN** los bloques del skeleton se ven sin ninguna animación
