# player-progress Specification

## Purpose

Define el seguimiento del progreso del jugador a lo largo de los días (rachas y estadísticas), la comparación con el resto de jugadores y el resultado para compartir.

## Requirements

### Requirement: Racha de días
El sistema SHALL contar la racha actual (días de juego consecutivos con el reto completado) y la mejor racha del jugador.

#### Scenario: Racha continuada
- **WHEN** el jugador completó los retos de ayer y anteayer y completa el de hoy
- **THEN** su racha actual es 3

#### Scenario: Racha rota
- **WHEN** el jugador no completó el reto de ayer y completa el de hoy
- **THEN** su racha actual es 1 y la mejor racha no cambia

### Requirement: Estadísticas personales
El sistema SHALL mostrar al jugador: días jugados, puntuación media, mejor puntuación con su año de destino, año más antiguo alcanzado, racha actual, mejor racha y cuántas respuestas ha encontrado de cada nivel de rareza. Sin retos completados, SHALL mostrar en su lugar una tarjeta que explique cómo conseguirlas, con acceso al reto de hoy.

#### Scenario: Consultar estadísticas
- **WHEN** el jugador abre "Estadísticas"
- **THEN** ve todos esos datos calculados a partir de sus retos completados

#### Scenario: Sin retos completados
- **WHEN** un jugador que no ha completado ningún reto abre "Estadísticas"
- **THEN** ve una tarjeta con el título "Aún no hay estadísticas", el texto "Termina tu primer reto para empezar tu racha." y el botón "Ir al reto de hoy", que lleva a la portada; no ve el título "Estadísticas" ni la tabla de estadísticas, y el título de la pestaña sigue siendo el de "Estadísticas"

### Requirement: Porcentaje de jugadores por respuesta
En el resumen del día, el sistema SHALL mostrar junto a cada respuesta del jugador el porcentaje de jugadores que completaron esa pregunta hoy y dieron la misma respuesta. El porcentaje SHALL indicarse como provisional mientras el día de juego siga abierto.

#### Scenario: Ver porcentaje
- **WHEN** 200 jugadores han cerrado la pregunta hoy y 50 dieron "Móvil"
- **THEN** junto a "Móvil" se muestra "25 %"

### Requirement: Resultado para compartir
El sistema SHALL generar un texto para compartir con el número del reto, el año de destino, los años retrocedidos y, por cada pregunta, una fila de emojis con un emoji por respuesta según su rareza, sin revelar el texto de ninguna respuesta. El sistema SHALL usar la función nativa de compartir del dispositivo cuando exista y, si no, copiarlo al portapapeles.

#### Scenario: Compartir
- **WHEN** el jugador pulsa "Compartir"
- **THEN** obtiene un texto del tipo "Back to Nostalgia #12 ⏪ 1981 (−45 años)" seguido de tres filas de emojis y el enlace del juego

#### Scenario: Sin respuestas en una pregunta
- **WHEN** el jugador no acertó ninguna respuesta en una pregunta
- **THEN** esa fila del texto muestra un indicador de pregunta vacía
