# Proposal

## Why

`juego-vivo` convirtió `/jugar` en un escenario vivo: cielo nocturno, autopista, HUD y piezas de cristal. La pantalla final se quedó como estaba: una página de cuatro paneles CRT apilados, con el letrero encima. La llegada del último salto se desvanece y da paso a ese documento, así que el viaje termina con un corte en vez de aterrizar.

Además, seis épocas (2010, 1960, 1950, 1910, 1900 y el siglo XIX) tienen fondo claro y apagan el cielo y la autopista. En buena parte de las partidas, el destino del viaje es precisamente donde el escenario desaparece.

## What Changes

- **La pantalla final pasa a ser un escenario**, como la portada: una primera pantalla completa y la información al hacer scroll.
  - **Primera pantalla:** el nombre de la época, el año de destino en grande, los años retrocedidos, el aviso del límite (si se alcanza), "Compartir" y la cuenta atrás hasta el próximo reto, más "Tu partida ↓" para bajar.
  - **Al hacer scroll,** en piezas de cristal: el hecho del año con su imagen y una lista de respuestas por pregunta. Cada pregunta muestra sus puntos; cada respuesta, el punto de color de su rareza, el nivel, los puntos y el %.
  - El pie de página va al final del scroll.
- **Sin letrero en la pantalla final.** Arriba solo flotan "Inicio" y los controles de audio, como en `/jugar`.
- **Llegada sin corte:** el año de la llegada se queda en su sitio y la pantalla final se construye a su alrededor, sin desvanecerse. Al abrir `/resultados` directamente o al recargar, la pantalla sale ya montada.
- **La época tiñe todo el escenario con suavidad:** el fondo del cielo, la autopista, el brillo del horizonte y el texto.
  - El cambio de color se hace durante la frenada del último salto, en alrededor de 1 s.
  - El cielo y la autopista se ven siempre, en todas las épocas.
- **BREAKING (visual): las seis épocas claras pasan a tener una paleta nocturna.** Desaparece el modo "contorno sólido, sin halo ni parpadeo" del letrero en épocas claras, porque ya no hay épocas claras.
- Desaparecen los emojis de rareza en la pantalla final, y "Tu partida: N puntos" pasa a ser la cabecera de la lista, con el total alineado como los puntos de cada pregunta. La explicación del % se acorta a una línea bajo la lista y conserva el aviso de provisional.

## Capabilities

### New Capabilities

Ninguna: la pantalla final ya pertenece a `time-travel-results`.

### Modified Capabilities

- `time-travel-results`: cambian estos requisitos:
  - la animación de viaje: llegada sin corte, sin desvanecerse;
  - la estética de época: tinte del escenario completo y paletas nocturnas;
  - el resumen del día: la primera pantalla y la lista por pregunta.

  Se añade un requisito para la composición de la pantalla final: sin letrero, primera pantalla completa e información al hacer scroll.
- `brand-header`:
  - el letrero deja de mostrarse en `/resultados`;
  - se quita el requisito "El letrero sigue el tema de la época", porque el tema de época solo existe en la pantalla final;
  - el parpadeo y el encendido dejan de mencionar las épocas claras.

## Impact

- **Código:** `src/pages/ResultsPage.tsx` (rehecha), `src/game/Arrival.tsx` (sin salida) y `src/pages/PlayPage.tsx` (tema de la época desde el último salto). En `src/layout/`: `Layout.tsx` (sin letrero en `/resultados`), `Starfield.tsx`, `NeonRoad.tsx` y `sky.ts` (colores del tema en vez de fijos).
- **Estilos:** `src/index.css`, con las paletas nocturnas de las seis épocas y nuevas variables de color para la pista y el cielo. Se retira `--decor`, y las transiciones de color van con `@property`. `src/game/YearFact.tsx` pasa a cristal.
- **Tests:** `ResultsPage.test.tsx`, `App.test.tsx` (letrero y pie por ruta), `NeonSign.test.tsx` (sin modo de época clara), `Arrival.test.tsx` y `e2e/day.spec.ts` (resultados).
- **Documentación:** DESIGN.md (pantalla final, épocas nocturnas, sin `--decor`).
- Sin cambios de base de datos, API ni dependencias.
