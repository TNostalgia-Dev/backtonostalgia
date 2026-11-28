# Tasks

## 1. Piezas compartidas

- [x] 1.1 Crear `src/components/Skeleton.tsx` con `SkeletonBlock` (`bg-accent/10 rounded-sm motion-safe:animate-pulse`, tamaño por `className`) y `LoadingStatus` (`role="status"` con «Cargando…» en `sr-only` y los hijos en un contenedor `aria-hidden="true"`); verificar con un test en `components.test.tsx` que solo hay un `status` «Cargando…» y que los bloques no aparecen en el árbol accesible.

## 2. Pantallas

- [x] 2.1 `StatsPage`: sustituir el `<p role="status">` por `StatsSkeleton` (panel con rejilla de 2×3 casillas y panel con 5 filas); verificar con un test en `StatsPage.test.tsx` que, antes de que resuelva `getMyStats`, se ve el `status` «Cargando…» y ninguna estadística real.
- [x] 2.2 `ResultsPage`: sustituir el `<p role="status">` por `ResultsSkeleton` (panel del año, panel del desglose con 5 preguntas y panel de la cuenta atrás), con el título «Resultados» oculto a la vista (`hideTitle`); verificar con un test en `ResultsPage.test.tsx` que mientras carga el `<h1>` «Resultados» es `sr-only` y existe el `status` «Cargando…».
- [x] 2.3 `AccountPage`: sustituir el `<p role="status">` por `AccountSkeleton` (paneles de identidad y de vincular email); verificar que el test existente «muestra "Cargando…" mientras recupera la sesión» sigue pasando.
- [x] 2.4 `PlayPage`: las fases de espera (`loading`, `ready` con autostart y `starting`) renderizan `QuestionSkeleton` (contador, enunciado, campo y botón); verificar con un test en `PlayPage.test.tsx` que, al pulsar «Jugar» en la portada con la primera pregunta pendiente, aparece el `status` «Cargando…».

## 3. Verificación de integración

- [x] 3.1 Ejecutar `pnpm typecheck`, `pnpm lint` y `pnpm test` y comprobar que pasan sin errores.
- [x] 3.2 Revisar en el navegador (`pnpm dev`, con la red ralentizada) las cuatro pantallas en carga, también con `prefers-reduced-motion: reduce` emulado, y comprobar que los skeletons tienen la forma de la vista y quedan quietos con movimiento reducido.

## Workflow follow-up

- Archivar el change con `/opsx:archive` cuando esté revisado.
