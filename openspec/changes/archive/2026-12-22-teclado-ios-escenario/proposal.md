# Proposal

## Why

En iPhone, la primera vez que el jugador toca el campo "Tu respuesta", el dock no se queda encima del teclado: el campo salta arriba del todo, con un hueco vacío debajo, y hay que arrastrar la pantalla para bajarlo. Quitar el foco y volver a ponerlo a veces lo arregla y a veces no. La causa es que Safari, al abrir el teclado, desplaza la vista (`visualViewport.offsetTop`). El escenario encoge su alto (`--app-h`) pero no sigue ese desplazamiento. La decisión 8 de `juego-vivo` arregló el alto y dejó la posición sin cubrir.

## What Changes

- `useAppHeight` publica también el desplazamiento de la vista visible en `--app-top` (`visualViewport.offsetTop`). Lo actualiza tanto en `resize` como en `scroll` de `visualViewport`.
- El escenario de `/jugar` se fija a la vista visible: `position: fixed`, arriba en `--app-top` y con alto `--app-h`. Así el dock queda pegado encima del teclado aunque Safari desplace la página, y no depende del orden en que lleguen los eventos.
- Las demás pantallas que usan `--app-h` (`ArrivalStage`, `ResultsPage`) no cambian: en ellas no hay campo de texto ni se abre el teclado.

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `game-stage`: el requisito "Dock de respuesta" pasa a exigir que, con el teclado abierto en el móvil (también en Safari de iPhone y desde el primer foco), el dock quede justo encima del teclado sin tener que desplazar la pantalla.

## Impact

- `src/layout/useAppHeight.ts`: escucha también `scroll` y fija `--app-top`.
- `src/layout/useAppHeight.test.ts`: cubre `--app-top`.
- `src/pages/PlayPage.tsx` (`Stage`): clases de posicionamiento fijo.
- Sin dependencias nuevas ni cambios de API ni de Supabase.
