# Spec Delta

## MODIFIED Requirements

### Requirement: Estadísticas personales
El sistema SHALL mostrar al jugador: días jugados, puntuación media, mejor puntuación con su año de destino, año más antiguo alcanzado, racha actual, mejor racha y cuántas respuestas ha encontrado de cada nivel de rareza. Sin retos completados, SHALL mostrar en su lugar una tarjeta que explique cómo conseguirlas, con acceso al reto de hoy.

#### Scenario: Consultar estadísticas
- **WHEN** el jugador abre "Estadísticas"
- **THEN** ve todos esos datos calculados a partir de sus retos completados

#### Scenario: Sin retos completados
- **WHEN** un jugador que no ha completado ningún reto abre "Estadísticas"
- **THEN** ve una tarjeta con el título "Aún no hay estadísticas", el texto "Termina tu primer reto para empezar tu racha." y el botón "Ir al reto de hoy", que lleva a la portada; no ve el título "Estadísticas" ni la tabla de estadísticas, y el título de la pestaña sigue siendo el de "Estadísticas"
