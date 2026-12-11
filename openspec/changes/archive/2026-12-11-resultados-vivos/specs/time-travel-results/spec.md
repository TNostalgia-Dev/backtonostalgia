# Spec Delta

## MODIFIED Requirements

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

### Requirement: Resumen del día
La pantalla final SHALL mostrar la puntuación total y una lista por pregunta con sus puntos y las respuestas del jugador. Cada respuesta SHALL llevar el color de su rareza, el nombre del nivel, sus puntos y el porcentaje de jugadores que la dieron. Una pregunta sin respuestas SHALL decir cuál era la Reliquia. La pantalla final SHALL mostrar también una cuenta atrás hasta el próximo reto.

#### Scenario: Ver resumen
- **WHEN** el jugador llega a la pantalla final
- **THEN** ve sus puntos totales, los puntos de cada pregunta, cada respuesta con su nivel, sus puntos y su porcentaje, y el tiempo restante hasta las 09:00

#### Scenario: Pregunta sin respuestas
- **WHEN** la pregunta 2 cerró sin respuestas y su Reliquia era "Máquina Neumática"
- **THEN** en la lista, la pregunta 2 muestra "+0" y "Sin respuestas · La Reliquia era Máquina Neumática"

## ADDED Requirements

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
