# time-travel-results Specification

## Purpose

Convierte la puntuación diaria en un viaje atrás en el tiempo y define la pantalla final que muestra el año alcanzado con la estética de esa época y un hecho histórico del año con su imagen.

## Requirements

### Requirement: Conversión de puntos en años
Cada punto SHALL equivaler a un año hacia atrás. El año de destino SHALL ser el año del día de juego menos la puntuación del día.

#### Scenario: Viaje normal
- **WHEN** el día de juego es de 2026 y el jugador obtiene 45 puntos
- **THEN** viaja a 1981 y se le muestra "Has retrocedido 45 años"

#### Scenario: Cero puntos
- **WHEN** el jugador obtiene 0 puntos
- **THEN** el año de destino es el año actual

### Requirement: Límite inferior de año
El año de destino MUST NOT ser anterior a un año mínimo configurable, inicialmente 1800. Si la puntuación lleva más atrás, el destino SHALL ser el año mínimo y se mostrarán igualmente los años retrocedidos reales.

#### Scenario: Puntuación por encima del límite
- **WHEN** en 2026 el jugador obtiene 250 puntos
- **THEN** el destino es 1800 y se indica que ha alcanzado el límite del viaje

#### Scenario: Puntuación que antes tocaba el límite
- **WHEN** en 2026 el jugador obtiene 200 puntos
- **THEN** el destino es 1826 y no se indica que haya alcanzado el límite

### Requirement: Animación de viaje
El viaje SHALL hacerse por partes: el salto de cada pregunta descuenta del año sus puntos. Al pulsar "Viajar" tras la tercera pregunta, el sistema SHALL mostrar el último salto hasta el año de destino y una llegada con ese año y los años retrocedidos, y después la pantalla final. Si la tercera cerró sin respuestas, el botón dice "Ver resultados" y la llegada se muestra sin salto. Con `prefers-reduced-motion: reduce` SHALL pasar a la pantalla final sin animación.

#### Scenario: Fin del reto
- **WHEN** el reto es de 2026, las preguntas 1 y 2 sumaron 30 puntos, la tercera cerró con 15 y el jugador pulsa "Viajar"
- **THEN** ve el año descender de 1996 a 1981, la llegada a 1981 con "Has retrocedido 45 años" y después la pantalla final

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y pulsa "Viajar" tras la tercera pregunta
- **THEN** llega a la pantalla final sin ver el salto ni la llegada

### Requirement: Estética de época
La pantalla final SHALL adoptar un tema visual propio de la época del año de destino. Cada década desde 1900 SHALL tener su tema; los años de 1800 a 1899 SHALL compartir un tema, que se muestra con el nombre "Siglo XIX".

#### Scenario: Destino en los 80
- **WHEN** el año de destino es 1987
- **THEN** la pantalla final usa el tema de los años 80

#### Scenario: Destino a principios del siglo XIX
- **WHEN** el año de destino es 1812
- **THEN** la pantalla final usa el tema del siglo XIX y muestra "Siglo XIX" como nombre de la época

### Requirement: Hecho del año
La pantalla final SHALL mostrar un solo hecho histórico del año de destino, elegido al azar entre los publicados para ese año. Junto al texto SHALL mostrar su imagen y un enlace "Más información" que se abre en una pestaña nueva. MUST NOT mostrar el autor ni la licencia de la imagen.

#### Scenario: Destino con hechos publicados
- **WHEN** el jugador llega a la pantalla final con destino 1934
- **THEN** ve un hecho de 1934 con su imagen y el enlace "Más información", sin autor ni licencia de la imagen

#### Scenario: Abrir más información
- **WHEN** el jugador pulsa "Más información"
- **THEN** se abre el artículo del tema en una pestaña nueva y la pantalla final sigue abierta

#### Scenario: Destino posterior al último año con hechos
- **WHEN** el año de destino es posterior al último año con hechos publicados, por ejemplo 2027 cuando aún no hay hechos de 2027
- **THEN** ve un hecho del último año con hechos publicados, con ese año en el título

### Requirement: Hecho fijo por partida
El hecho elegido para una partida SHALL quedar asociado a ella. Cada vez que el jugador vuelva a abrir la pantalla final de esa partida SHALL ver el mismo hecho, aunque recargue la página o se publiquen hechos nuevos para ese año. Si el hecho asociado deja de estar publicado, SHALL elegirse otro del mismo año.

#### Scenario: Recargar la pantalla final
- **WHEN** el jugador ve un hecho de 1934 y recarga la página
- **THEN** ve el mismo hecho

#### Scenario: Hechos nuevos del mismo año
- **WHEN** después de que el jugador vea su hecho se publican hechos nuevos de su año de destino y vuelve a abrir la pantalla final
- **THEN** ve el mismo hecho que antes

#### Scenario: El hecho deja de publicarse
- **WHEN** el hecho asociado a la partida se retira del contenido y el jugador vuelve a abrir la pantalla final
- **THEN** ve otro hecho del mismo año, que a partir de entonces queda fijo

### Requirement: Ilustración cuando no hay imagen
Si el hecho mostrado no tiene imagen, la pantalla final SHALL mostrar en su lugar una ilustración propia de la categoría del hecho, con los colores del tema de la época. La ilustración MUST NOT cargar recursos externos.

#### Scenario: Hecho de música sin imagen
- **WHEN** el hecho mostrado es de la categoría `musica` y no tiene imagen
- **THEN** se ve la ilustración de música con los colores del tema de la época de destino

### Requirement: Imagen accesible y sin saltos
La imagen o la ilustración del hecho SHALL tener un texto alternativo que describa lo que muestra. Su hueco SHALL reservarse antes de que la imagen cargue, para que la pantalla no salte. Si la imagen no carga, SHALL mostrarse la ilustración de la categoría.

#### Scenario: Imagen lenta
- **WHEN** la imagen del hecho tarda en cargar
- **THEN** su hueco ya ocupa su tamaño final y el texto no se desplaza al aparecer la imagen

#### Scenario: Imagen que falla
- **WHEN** la imagen del hecho no se puede cargar
- **THEN** se muestra la ilustración de la categoría del hecho

### Requirement: Resumen del día
La pantalla final SHALL mostrar la puntuación total, el desglose por pregunta, las respuestas del jugador con su rareza y una cuenta atrás hasta el próximo reto.

#### Scenario: Ver resumen
- **WHEN** el jugador llega a la pantalla final
- **THEN** ve sus puntos totales, los puntos de cada pregunta y el tiempo restante hasta las 09:00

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
