# Tasks

## 1. Tarjeta de estadísticas vacías

- [x] 1.1 En `StatsPage`, cuando `loaded.status === 'ready'` y `days_played === 0`, pasar `hideTitle` a `Page` y sustituir el `<p>` y el botón sueltos por un `CrtFrame` (`flex flex-col gap-5`) con un `h2` "Aún no hay estadísticas" (mismo estilo que "Respuestas encontradas"), el texto "Termina tu primer reto para empezar tu racha." y un `ButtonLink` "Ir al reto de hoy" a `/`. Con carga, error o estadísticas, el título sigue visible. Verificar con `pnpm typecheck` y `pnpm lint`.
- [x] 1.2 Actualizar en `src/pages/StatsPage.test.tsx` el test "sin retos terminados": comprobar el encabezado "Aún no hay estadísticas", el texto, el enlace "Ir al reto de hoy" con `href="/"` y que no se ven "Días jugados" ni el `h1` "Estadísticas" (oculto con `sr-only`). Verificar que `pnpm test` pasa.

## 2. Integración

- [x] 2.1 Ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`, y comprobar en el navegador (dev) `/estadisticas` con un jugador nuevo (sale la tarjeta y no el título) y con un jugador con retos terminados (la pantalla no cambia).
