# Proposal

## Why

Mientras se cargan los datos, las pantallas Cuenta, Estadísticas, Resultados y Jugar solo muestran un texto suelto «Cargando…». Cuando llegan los datos, la página salta de golpe a su forma final. Un skeleton con la forma de la pantalla que va a aparecer hace la espera más corta a la vista, evita ese salto y encaja con la estética CRT/neón del resto de la interfaz.

## What Changes

- Las cuatro pantallas que hoy muestran «Cargando…» muestran en su lugar un skeleton con la estructura de su vista habitual: paneles, títulos de sección, filas y bloques.
- En `/jugar`, todas las esperas (cargar el reto y pedir la primera pregunta) muestran el skeleton de la pregunta, porque desde la portada la partida arranca directamente.
- El skeleton dibuja el caso habitual de cada pantalla: Estadísticas con datos y Resultados sin la sección de curiosidades. Si el resultado real es otro, la pantalla cambia al llegar los datos.
- Mientras cargan, Resultados y Jugar no muestran título visible (solo para lectores de pantalla y en la pestaña); el resto mantiene su título de ruta.
- Los lectores de pantalla siguen oyendo «Cargando…» como estado, y los bloques del skeleton quedan ocultos para ellos.
- Con `prefers-reduced-motion`, el skeleton se queda quieto, sin pulso.
- Las pantallas de error y de reintento no cambian.

## Capabilities

### New Capabilities

- `loading-states`: cómo se representa la espera mientras una pantalla obtiene sus datos (skeleton con su forma, anuncio accesible y respeto al movimiento reducido).

### Modified Capabilities

(ninguna)

## Impact

- Código: `src/pages/AccountPage.tsx`, `src/pages/StatsPage.tsx`, `src/pages/ResultsPage.tsx`, `src/pages/PlayPage.tsx`, y un componente base de skeleton nuevo en `src/components/`.
- Tests: los de página que esperan `role="status"` con «Cargando…» (`AccountPage.test.tsx`) siguen valiendo. Se añaden comprobaciones de que el skeleton aparece en cada pantalla.
- Sin dependencias nuevas: la animación usa utilidades de Tailwind que ya están en el proyecto.
- Sin cambios en la API ni en los datos.
