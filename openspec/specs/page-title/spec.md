# page-title Specification

## Purpose

Define cómo se presenta el título común de cada pantalla: cuándo se ve, cómo se muestra dentro de la interfaz de neón y cómo sigue disponible para la pestaña y las tecnologías de asistencia.

## Requirements

### Requirement: Título visible en su propia tarjeta
Cuando una pantalla muestra su título, el sistema SHALL presentarlo dentro de una tarjeta propia (el panel de neón de la app), con el texto centrado, antes del resto del contenido y separada de él. La tarjeta MUST contener solo el título. El título MUST conservar la tipografía display en mayúsculas cursivas y el degradado del rótulo aplicado a todo el texto.

#### Scenario: Privacidad

- **WHEN** el jugador abre `/privacidad`
- **THEN** ve arriba una tarjeta con el título "Privacidad" centrado y, debajo, la tarjeta con la política, cuyo texto sigue alineado a la izquierda

#### Scenario: Tu cuenta

- **WHEN** el jugador abre `/cuenta` y su cuenta ha cargado
- **THEN** ve una tarjeta con el título "Tu cuenta" centrado, seguida de las tarjetas "Tu identidad" y "Borrar mis datos" como hasta ahora

#### Scenario: Estadísticas con retos terminados

- **WHEN** el jugador ha terminado al menos un reto y abre `/estadisticas`
- **THEN** ve una tarjeta con el título "Estadísticas" centrado y, debajo, sus estadísticas

#### Scenario: Página no encontrada

- **WHEN** el jugador abre una ruta que no existe
- **THEN** ve una tarjeta con el título "Página no encontrada" centrado y, debajo, el "404", el texto y el botón "Volver al inicio"

#### Scenario: Pantalla con error

- **WHEN** la carga de Resultados falla
- **THEN** ve una tarjeta con el título "Resultados" centrado y, debajo, el mensaje de error y el botón "Reintentar"

#### Scenario: Pantalla estrecha

- **WHEN** el jugador abre `/privacidad` en una pantalla de 360 px de ancho
- **THEN** el título se ve completo dentro de su tarjeta, centrado, sin desbordar ni cortarse, incluida la inclinación de la última letra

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
