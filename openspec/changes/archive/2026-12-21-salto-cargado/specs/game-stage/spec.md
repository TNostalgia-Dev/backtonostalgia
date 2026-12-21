## ADDED Requirements

### Requirement: Salto en una sola secuencia
En el salto, las estrellas SHALL estirarse en estelas, la autopista SHALL acelerar y el año del HUD SHALL descontar los puntos. Todos los saltos SHALL seguir la misma secuencia: acelerar desde lento, mantener la velocidad mientras el coche carga y pasar a toda velocidad, momento en que la autopista deja paso a las estelas del túnel. Después SHALL acabar en un destello y frenar poco a poco. La siguiente lectura MUST NOT empezar antes de que termine.

#### Scenario: Viajar tras la pregunta 1
- **WHEN** la pregunta 1 cerró con 14 puntos en un reto de 2026 y el jugador pulsa "Viajar"
- **THEN** ve retirarse las estrellas de sus respuestas; después las estelas y la autopista aceleran, el escenario pasa a toda velocidad y acaba en un destello mientras el año pasa de 2026 a 2012; tras frenar empieza la lectura de la pregunta 2 con sus 3 segundos completos

#### Scenario: Todo salto entra en el túnel
- **WHEN** la pregunta cerró con 5 puntos y el jugador pulsa "Viajar"
- **THEN** a toda velocidad la autopista se apaga y las estelas llenan también la parte baja de la pantalla, y el salto acaba en un destello

### Requirement: Duración del salto
El tramo a toda velocidad SHALL durar más cuantos más años se retroceden, de modo que el salto dura de 3,4 a 6,7 segundos desde que empieza hasta el destello.

#### Scenario: Salto de 14 años
- **WHEN** la pregunta cerró con 14 puntos y el jugador pulsa "Viajar"
- **THEN** el destello llega unos 3,7 segundos después de empezar el salto

#### Scenario: Duración máxima
- **WHEN** la pregunta cerró con 60 puntos y el jugador pulsa "Viajar"
- **THEN** el destello llega como mucho 6,7 segundos después de empezar el salto

## REMOVED Requirements

### Requirement: Salto entre preguntas
**Reason**: el salto deja de tener una versión corta sin túnel ni destello y su duración cambia.
**Migration**: ver "Salto en una sola secuencia" y "Duración del salto".
