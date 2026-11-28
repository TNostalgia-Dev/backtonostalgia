# time-travel-results Specification

## Purpose

Convierte la puntuación diaria en un viaje atrás en el tiempo y define la pantalla final que muestra el año alcanzado con la estética y las curiosidades de esa época.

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
El año de destino MUST NOT ser anterior a un año mínimo configurable, inicialmente 1850. Si la puntuación lleva más atrás, el destino SHALL ser el año mínimo y se mostrarán igualmente los años retrocedidos reales.

#### Scenario: Puntuación por encima del límite
- **WHEN** en 2026 el jugador obtiene 200 puntos
- **THEN** el destino es 1850 y se indica que ha alcanzado el límite del viaje

### Requirement: Animación de viaje
Al completar la tercera pregunta, el sistema SHALL mostrar una animación de cuenta regresiva de años desde el año actual hasta el año de destino antes de la pantalla final.

#### Scenario: Fin del reto
- **WHEN** se cierra la tercera pregunta y el jugador pulsa "Viajar"
- **THEN** ve el contador de años descender hasta el año de destino

### Requirement: Estética de época
La pantalla final SHALL adoptar un tema visual propio de la época del año de destino. Cada década desde 1900 SHALL tener su tema; los años de 1850 a 1899 SHALL compartir un tema.

#### Scenario: Destino en los 80
- **WHEN** el año de destino es 1987
- **THEN** la pantalla final usa el tema de los años 80

### Requirement: Curiosidades del año
La pantalla final SHALL mostrar entre 1 y 3 curiosidades en español sobre el año de destino (tecnología, cultura, sucesos), con prioridad a la cultura hispanohablante.

#### Scenario: Año con curiosidades
- **WHEN** el año de destino es 1992
- **THEN** se muestran curiosidades de 1992

### Requirement: Resumen del día
La pantalla final SHALL mostrar la puntuación total, el desglose por pregunta, las respuestas del jugador con su rareza y una cuenta atrás hasta el próximo reto.

#### Scenario: Ver resumen
- **WHEN** el jugador llega a la pantalla final
- **THEN** ve sus puntos totales, los puntos de cada pregunta y el tiempo restante hasta las 09:00
