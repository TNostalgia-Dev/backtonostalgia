## ADDED Requirements

### Requirement: Acceso a la pantalla final solo con el reto completado
La pantalla final SHALL mostrarse solo si el jugador ha completado el reto del día. Si el reto está sin empezar, a medias o ese día no hay reto, el sistema SHALL llevarlo a la portada sin dejar la pantalla final en el historial. Mientras se consulta el estado SHALL mostrarse un indicador de carga, y si la consulta falla, un mensaje de error con la opción de reintentar.

#### Scenario: Reto sin empezar
- **WHEN** un jugador que no ha empezado el reto de hoy abre directamente la pantalla final
- **THEN** se le lleva a la portada, que le ofrece "Jugar"

#### Scenario: Reto a medias
- **WHEN** un jugador con el reto de hoy a medias abre directamente la pantalla final
- **THEN** se le lleva a la portada, que le ofrece "Seguir jugando"

#### Scenario: Día sin reto
- **WHEN** un jugador abre la pantalla final un día en que no hay reto
- **THEN** se le lleva a la portada

#### Scenario: Volver atrás tras la redirección
- **WHEN** un jugador ha sido llevado a la portada desde la pantalla final y pulsa "atrás" en el navegador
- **THEN** no vuelve a la pantalla final

#### Scenario: Reto completado
- **WHEN** un jugador que ha completado el reto de hoy abre la pantalla final
- **THEN** ve su viaje en el tiempo y el resumen del día

#### Scenario: Fallo al consultar
- **WHEN** falla la consulta de los resultados al abrir la pantalla final
- **THEN** ve un mensaje de error y un botón "Reintentar", y no se le lleva a la portada

### Requirement: Resultados del reto recién jugado
Al terminar la animación de viaje, la pantalla final SHALL mostrar los resultados del reto que el jugador acaba de completar, aunque entretanto haya empezado el reto de un nuevo día.

#### Scenario: Terminar el reto de ayer después de las 09:00
- **WHEN** un jugador cierra la pregunta 3 del reto del día anterior dentro de los 15 minutos de gracia y pulsa "Viajar"
- **THEN** al acabar la animación ve los resultados del reto del día anterior y no se le lleva a la portada
