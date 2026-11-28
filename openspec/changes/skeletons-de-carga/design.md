# Design

## Context

Hoy hay cuatro ramas de carga, y todas renderizan `<Page title="…"><p role="status">Cargando…</p></Page>`:

- `AccountPage` (`status === 'loading'`)
- `StatsPage` (`loaded.status === 'loading'`)
- `ResultsPage` (`loaded.status === 'loading'`)
- `PlayPage` (fases `loading`, `ready` con autostart y `starting`, que comparten rama)

Cada vista real se monta con `Page` y `CrtFrame`. `CrtFrame` aporta las líneas de barrido y el neón. El proyecto ya usa `motion-safe:animate-pulse` de Tailwind v4 (en `Countdown` y `QuestionReveal`) para respetar `prefers-reduced-motion`. Ver proposal.md para la motivación.

## Goals / Non-Goals

**Goals:**

- Cada skeleton vive junto a la vista que imita, en el mismo fichero de página, para que al cambiar una se vea la otra.
- Que no haga falta CSS nuevo ni dependencias nuevas.

**Non-Goals:**

- Retardo antes de mostrar el skeleton para evitar el parpadeo en cargas rápidas. Se añadirá si llega a notarse.
- Skeleton para las fases `travel`, `reveal` o cualquier pantalla de error.
- Prever las variantes de los datos (estado vacío de Estadísticas, curiosidades de Resultados).

## Decisions

### 1. Una sola pieza compartida: `Skeleton`

`src/components/Skeleton.tsx` define dos piezas:

- **`SkeletonBlock`**: un `<div>` vacío con fondo `bg-accent/10`, `rounded-sm` y `motion-safe:animate-pulse`. Su tamaño llega por `className` (`h-6 w-1/2`…).
- **`LoadingStatus`**: envuelve los bloques. Renderiza `<span role="status" className="sr-only">Cargando…</span>` más los hijos dentro de un contenedor con `aria-hidden="true"`.

Con esto cumplimos la spec de accesibilidad en un único sitio, y cada página solo compone bloques.

**Alternativas descartadas:**

- Una librería de skeletons: es una dependencia para algo que son tres clases de Tailwind.
- Un skeleton genérico de «N paneles»: no tendría la forma de cada pantalla, que es justo lo que pide el cambio.
- Un componente de skeleton por página en `components/`: alejaría el skeleton de la vista que imita.

### 2. Skeleton por página, dentro de `Page` y `CrtFrame`

Cada página define una función local (`StatsSkeleton`, `ResultsSkeleton`, `AccountSkeleton` y `QuestionSkeleton` en PlayPage). Cada una repite los `CrtFrame` y la rejilla o lista de su vista real, con `SkeletonBlock` en el lugar de cada texto, y se renderiza dentro del mismo `<Page title="<genérico>">` de hoy.

El `Page` de carga usa el título de la ruta. En Resultados lleva `hideTitle` (como ya hacía Jugar): «Resultados» desaparecería al llegar «Reto #N», así que mejor no mostrarlo; sigue en la pestaña y como `h1` `sr-only`.

### 3. PlayPage: un solo skeleton de pregunta

Desde el PR #11, «Jugar» en la portada arranca la partida sin pantalla intermedia: las tres fases de espera (`loading`, `ready` con autostart y `starting`) acaban en la pregunta. Comparten rama y renderizan `QuestionSkeleton`. Al entrar en `/jugar` sin autostart, el skeleton se ve un instante antes de redirigir a la portada o de mostrar «ya has jugado». Lo aceptamos.

**Descartado:** el skeleton de la tarjeta «Empezar», porque esa tarjeta ya no existe.

### 4. Bloques con `aria-hidden`, no `aria-busy`

Basta un `role="status"` con texto oculto: es el patrón que ya usan los tests (`getByRole('status')`) y no cambia lo que se anuncia hoy. Con `aria-busy` en la sección también se evitarían lecturas parciales, pero en esta interfaz no hay nada que se lea a medias, así que no aporta nada.

## Risks / Trade-offs

- **[Riesgo] El skeleton se desincroniza de la vista real cuando esta cambie** → Mitigación: vive en el mismo fichero, justo encima de la vista.
- **[Riesgo] Parpadeo si la API responde muy rápido** → Mitigación: lo aceptamos por ahora (Non-Goals). Si se nota, se añade el retardo en `LoadingStatus`, que es un único punto.
- **[Trade-off] Pequeño salto de layout cuando los datos no coinciden con el caso habitual** (estado vacío, curiosidades) → Lo aceptamos: la spec lo permite de forma explícita.
- **[Riesgo] Tests que buscan un `status` único** → En carga solo existe el `status` de `LoadingStatus`. Los otros `status` (AnswerInput, ShareButton) solo aparecen con la vista real.
