# Spec Delta

## MODIFIED Requirements

### Requirement: Límite inferior de año
El año de destino MUST NOT ser anterior a un año mínimo configurable, inicialmente 1800. Si la puntuación lleva más atrás, el destino SHALL ser el año mínimo y se mostrarán igualmente los años retrocedidos reales.

#### Scenario: Puntuación por encima del límite
- **WHEN** en 2026 el jugador obtiene 250 puntos
- **THEN** el destino es 1800 y se indica que ha alcanzado el límite del viaje

#### Scenario: Puntuación que antes tocaba el límite
- **WHEN** en 2026 el jugador obtiene 200 puntos
- **THEN** el destino es 1826 y no se indica que haya alcanzado el límite

### Requirement: Estética de época
La pantalla final SHALL adoptar un tema visual propio de la época del año de destino. Cada década desde 1900 SHALL tener su tema; los años de 1800 a 1899 SHALL compartir un tema, que se muestra con el nombre "Siglo XIX".

#### Scenario: Destino en los 80
- **WHEN** el año de destino es 1987
- **THEN** la pantalla final usa el tema de los años 80

#### Scenario: Destino a principios del siglo XIX
- **WHEN** el año de destino es 1812
- **THEN** la pantalla final usa el tema del siglo XIX y muestra "Siglo XIX" como nombre de la época

## ADDED Requirements

### Requirement: Hecho del año
La pantalla final SHALL mostrar un solo hecho histórico del año de destino, elegido al azar entre los publicados para ese año. Junto al texto SHALL mostrar su imagen y un enlace "Más información" que se abre en una pestaña nueva. MUST NOT mostrar el autor ni la licencia de la imagen.

#### Scenario: Destino con hechos publicados
- **WHEN** el jugador llega a la pantalla final con destino 1934
- **THEN** ve un hecho de 1934 con su imagen y el enlace "Más información", sin autor ni licencia de la imagen

#### Scenario: Abrir más información
- **WHEN** el jugador pulsa "Más información"
- **THEN** se abre el artículo del tema en una pestaña nueva y la pantalla final sigue abierta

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

## REMOVED Requirements

### Requirement: Curiosidades del año
**Reason**: Se sustituye por un solo hecho del año, positivo, con imagen y fijo por partida, elegido entre unos 20 por año.
**Migration**: Ver "Hecho del año" y la capacidad `year-facts`. Las curiosidades actuales que cumplen el criterio positivo pasan a ser hechos con imagen.
