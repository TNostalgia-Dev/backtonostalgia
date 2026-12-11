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
El viaje SHALL hacerse por partes: el salto de cada pregunta descuenta del año sus puntos. Al pulsar "Viajar" tras la tercera pregunta, el sistema SHALL mostrar el último salto hasta el año de destino y una llegada con ese año y los años retrocedidos. La pantalla final MUST aparecer con ese año en el mismo sitio. Si la tercera cerró sin respuestas, el botón dice "Ver resultados" y la llegada se muestra sin salto. Con movimiento reducido SHALL pasar a la pantalla final sin animación.

#### Scenario: Fin del reto
- **WHEN** el reto es de 2026, las preguntas 1 y 2 sumaron 30 puntos, la tercera cerró con 15 y el jugador pulsa "Viajar"
- **THEN** ve el año descender de 1996 a 1981 y la llegada a 1981 con "Has retrocedido 45 años", y la pantalla final aparece con ese 1981 en el mismo sitio, sin que se desvanezca ni salte

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y pulsa "Viajar" tras la tercera pregunta
- **THEN** llega a la pantalla final sin ver el salto ni la llegada

### Requirement: Estética de época
La pantalla final SHALL adoptar un tema visual propio de la época del año de destino. Cada década desde 1900 SHALL tener su tema; los años de 1800 a 1899 SHALL compartir un tema, que se muestra con el nombre "Siglo XIX". El tema SHALL teñir con suavidad el fondo del cielo, la autopista, el brillo del horizonte y los textos. En todas las épocas, el cielo con sus estrellas y la autopista MUST seguir viéndose, sobre un fondo nocturno.

#### Scenario: Destino en los 80
- **WHEN** el año de destino es 1987
- **THEN** la pantalla final usa el tema de los años 80

#### Scenario: Destino a principios del siglo XIX
- **WHEN** el año de destino es 1812
- **THEN** la pantalla final usa el tema del siglo XIX y muestra "Siglo XIX" como nombre de la época

#### Scenario: Época de colores claros
- **WHEN** el año de destino es 2011
- **THEN** la pantalla final tiene fondo nocturno con el cielo, sus estrellas y la autopista a la vista, teñidos con los colores de los años 2010, y los textos se leen con contraste suficiente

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
La pantalla final SHALL mostrar la puntuación total y una lista por pregunta con sus puntos y las respuestas del jugador. Cada respuesta SHALL llevar el color de su rareza, el nombre del nivel, sus puntos y el porcentaje de jugadores que la dieron. Una pregunta sin respuestas SHALL decir cuál era la Reliquia. La pantalla final SHALL mostrar también una cuenta atrás hasta el próximo reto.

#### Scenario: Ver resumen
- **WHEN** el jugador llega a la pantalla final
- **THEN** ve sus puntos totales, los puntos de cada pregunta, cada respuesta con su nivel, sus puntos y su porcentaje, y el tiempo restante hasta las 09:00

#### Scenario: Pregunta sin respuestas
- **WHEN** la pregunta 2 cerró sin respuestas y su Reliquia era "Máquina Neumática"
- **THEN** en la lista, la pregunta 2 muestra "+0" y "Sin respuestas · La Reliquia era Máquina Neumática"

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

### Requirement: Pantalla final como escenario
La pantalla final SHALL verse sobre el cielo y la autopista, sin el letrero de neón. Su primera pantalla SHALL ocupar todo el alto y mostrar el nombre de la época, el año de destino y los años retrocedidos arriba; el hecho del año en medio; y el aviso del límite si se alcanza, "Compartir", la cuenta atrás y un acceso a la partida abajo. Tras la llegada, el año SHALL subir desde el centro antes de que aparezca lo demás. La lista y el pie SHALL quedar debajo.

#### Scenario: Primera pantalla
- **WHEN** el jugador abre la pantalla final de un viaje a 2011 en una pantalla de 390 × 844 px
- **THEN** sin hacer scroll ve "Años 2010", "2011" y "Has retrocedido 15 años" arriba, el hecho de 2011 con su imagen, "Compartir" y la cuenta atrás, todo entero, y no ve el letrero ni la lista de respuestas

#### Scenario: Bajar a la partida
- **WHEN** el jugador pulsa el acceso para bajar o hace scroll
- **THEN** ve la lista de respuestas por pregunta y, al final, el pie de página

#### Scenario: Abrir directamente
- **WHEN** el jugador que ha completado el reto abre `/resultados` desde la portada o recarga la página
- **THEN** ve la pantalla final ya montada, con el año arriba, el hecho del año y el tema de su época, sin salto, llegada ni subida del año

#### Scenario: Del centro a su sitio
- **WHEN** el jugador llega a la pantalla final tras el último salto y hay hecho para su año
- **THEN** ve el año en el centro, como en la llegada; al llegar los datos, el año sube y después aparecen el hecho del año, "Compartir" y la cuenta atrás

#### Scenario: Sin hecho para el año
- **WHEN** el jugador llega a la pantalla final y no hay hecho para su año
- **THEN** el año se queda en el centro y "Compartir" y la cuenta atrás aparecen debajo

### Requirement: Paso a la época en la llegada
Al terminar el reto, el escenario SHALL pasar de los colores de la partida a los del tema de la época de destino durante la frenada del último salto, de forma gradual en alrededor de un segundo, sin un cambio brusco de color. Con `prefers-reduced-motion: reduce` el tema SHALL aplicarse directamente.

#### Scenario: Llegada a los años 70
- **WHEN** el último salto lleva al jugador a 1974
- **THEN** mientras frena el salto, el cielo, la autopista y el año pasan poco a poco a los colores de los años 70, y la llegada ya se ve con ellos

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y termina el reto con destino en 1974
- **THEN** la pantalla final aparece directamente con los colores de los años 70
