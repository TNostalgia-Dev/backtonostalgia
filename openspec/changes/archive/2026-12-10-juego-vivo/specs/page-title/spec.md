# Spec Delta

## MODIFIED Requirements

### Requirement: Título oculto sin tarjeta
Cuando una pantalla oculta su título a la vista, el sistema MUST NOT mostrar la tarjeta del título ni dejar su hueco. El título SHALL seguir siendo el encabezado principal para las tecnologías de asistencia, y la pestaña SHALL mantener su título.

#### Scenario: Portada

- **WHEN** el jugador abre la portada
- **THEN** no ve ninguna tarjeta de título; el lema y la acción principal van directamente bajo el rótulo, y un lector de pantalla anuncia el encabezado "El reto de hoy"

#### Scenario: Estadísticas sin retos terminados

- **WHEN** el jugador que aún no ha terminado ningún reto abre `/estadisticas`
- **THEN** ve solo la tarjeta "Aún no hay estadísticas", sin tarjeta de título, y la pestaña sigue diciendo "Estadísticas"

#### Scenario: Resultados mientras cargan

- **WHEN** el jugador abre `/resultados` y los datos aún no han llegado
- **THEN** ve el skeleton sin tarjeta de título, y el encabezado accesible dice "Resultados"
