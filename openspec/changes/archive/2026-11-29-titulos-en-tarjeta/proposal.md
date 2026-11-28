# Proposal

## Why

El título de cada pantalla ("Privacidad", "Tu cuenta", "Estadísticas"…) aparece suelto encima de los paneles de neón y alineado a la izquierda, así que parece un texto fuera de sitio y no parte de la interfaz. Meterlo en su propia tarjeta y centrarlo lo convierte en un cartel coherente con el resto de paneles y con el letrero de neón de la cabecera.

## What Changes

- Todo título de página visible se muestra dentro de su propia tarjeta (el panel de neón de la app), con el texto centrado, encima del contenido de la pantalla.
- Afecta a todas las pantallas que hoy enseñan el título:
  - "Privacidad";
  - "Tu cuenta" (también mientras carga y con error);
  - "Estadísticas" (mientras carga, con error y con retos terminados);
  - "Página no encontrada" (404);
  - "Resultados" y "Jugar" cuando muestran un error.
- Se mantienen el color, la tipografía y el tamaño actuales del título; cambian solo el contenedor y la alineación.
- Los títulos que hoy están ocultos siguen ocultos (portada, pregunta, revelado, viaje, Resultados y Jugar mientras cargan, y Estadísticas sin retos terminados). Siguen disponibles para lectores de pantalla y como título de la pestaña.
- El contenido de las pantallas no cambia: sus tarjetas siguen igual y alineadas como ahora.

## Capabilities

### New Capabilities

- `page-title`: presentación del título común de cada pantalla. Cubre cuándo se ve, cómo se muestra (tarjeta propia, centrado) y su disponibilidad para tecnologías de asistencia y para la pestaña.

### Modified Capabilities

_(ninguna)_

## Impact

- `src/components/Page.tsx`: el `<h1>` visible pasa a ir dentro de un `CrtFrame`, centrado. Con `hideTitle` no se pinta la tarjeta.
- Pantallas afectadas sin cambios en su código: `PrivacyPage`, `AccountPage`, `StatsPage`, `NotFoundPage`, y los estados de error de `ResultsPage` y `PlayPage`.
- Tests: los que buscan el título por su rol de encabezado no deberían cambiar. Puede hacer falta un test de `Page` que cubra la tarjeta y el caso oculto.
- Compatible con `estadisticas-estado-vacio` (sigue usando `hideTitle`) y con `loading-states` (los títulos ocultos durante la carga siguen ocultos).
- Sin cambios en el servidor, en las RPC ni en los datos.
