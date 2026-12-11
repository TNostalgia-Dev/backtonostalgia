# Tasks

## 1. Épocas nocturnas y escenario teñido

- [x] 1.1 En `src/index.css`, sustituir las paletas de las seis épocas claras por las nocturnas de design.md (decisión 6) y quitar `--decor`, `color-scheme: light` y los `--scanline` claros. Quitar también todos los usos de `--decor` (resplandor del cielo, autopista, trazo y halo del letrero, keyframes de encendido y barrido) y la comprobación de `--decor` en `useNeonFlicker` (`signAtRest` solo mira el movimiento reducido). Actualizar `NeonSign.test.tsx` y `components.test.tsx` y verificar con `pnpm test` que no queda ningún test de época clara.
- [x] 1.2 Añadir `--road-1`, `--road-2`, `--glow-top` y `--glow-horizon`, con los valores actuales en la base y derivadas de la paleta en una sola regla `[data-era]` (design.md, decisión 5). Usarlas en `body::before` y en `NeonRoad.tsx`, que las lee en cada fotograma. Verificar con `pnpm lint` y `pnpm build`.
- [x] 1.3 Comprobar el contraste AA de `ink` y `muted` sobre `bg` y `surface` en las seis paletas nuevas y dejar las medidas en el informe de la tarea. Si alguna falla, ajustar el color y anotarlo en design.md.
- [x] 1.4 Actualizar DESIGN.md: las épocas son todas nocturnas, la tabla de paletas, las variables del escenario, y desaparecen `--decor` y el letrero en épocas claras. Verificar que DESIGN.md ya no contiene "--decor" ni "épocas claras".

## 2. Transición a la época en la llegada

- [x] 2.1 Registrar con `@property` (`<color>`) los colores del tema y las variables del escenario. Añadir la transición de 1 s bajo `html[data-era-arriving]`, desactivada con `prefers-reduced-motion: reduce`. Verificar con `pnpm build`.
- [x] 2.2 Mover `useEraTheme` a `src/layout/era.ts` (design.md, decisión 4) y añadir `onBrake` a `runWarp`. Con un test en `scene.test.ts`, comprobar que `onBrake` se llama una vez, al empezar la frenada (con temporizadores falsos, tras `warpDuration` y antes de `BRAKE_MS`).
- [x] 2.3 En `PlayPage`:
  - poner la época de destino y `data-era-arriving` en la frenada del último salto, o al montar `Arrival` si la tercera pregunta cerró sin respuestas;
  - con movimiento reducido, la época va sin atributo de transición;
  - no quitar la época al navegar a `/resultados`.

  Tests en `PlayPage.test.tsx`: tras el último salto `<html>` tiene el `data-era` del año de destino, y en una partida a medias no tiene `data-era`.

## 3. Ruta de escenario y llegada sin corte

- [x] 3.1 En `Layout`, hacer que `/resultados` no muestre el letrero, con la cabecera flotando ("Inicio" y audio) y `main` a todo el ancho, y con el pie al final (design.md, decisión 1). Actualizar `App.test.tsx`:
  - en `/resultados` no está "Back to Nostalgia" pero sí "Volver al inicio", "Sonido" y el pie;
  - en `/estadisticas` sigue el letrero.
- [x] 3.2 Crear `ArrivalStage`: una rejilla a todo el alto con tres filas, el año y los años retrocedidos en el centro, y las filas de arriba y abajo opcionales (design.md, decisión 2). Usarla en `Arrival` sin la salida con fundido, y pasar en `state` el año, los años retrocedidos y la fecha. Actualizar `Arrival.test.tsx`: navega al acabar la pausa, sin fundido, y con movimiento reducido navega al momento.

## 4. Pantalla final

- [x] 4.1 Rehacer la primera pantalla de `ResultsPage` con `ArrivalStage`:
  - el nombre de la época y, si se alcanza el límite, el aviso;
  - "Compartir", la cuenta atrás y el enlace "Tu partida ↓" al ancla de la lista.

  El año sale al momento desde `state`, y lo demás entra con un fundido de 400 ms al llegar los datos (design.md, decisión 3). Sin `state`, un skeleton con la forma de la primera pantalla. Tests en `ResultsPage.test.tsx`:
  - con `state`, el año está antes de que resuelva la API;
  - sin `state`, sale el skeleton;
  - no hay letrero;
  - el aviso del límite sale con 250 puntos.
- [x] 4.2 Pasar `YearFact` a pieza de cristal (`--glass` y `--glass-line`) debajo de la primera pantalla y verificar con los tests de `YearFact` y `ResultsPage` que siguen el título "Qué pasaba en AAAA", la imagen y "Más información".
- [x] 4.3 Crear la lista "Tu partida" en cristal (design.md, decisión 7):
  - la cabecera con el total;
  - por pregunta, el enunciado y "+N";
  - por respuesta, el punto de rareza, el texto, el nivel, "+N" y el %;
  - "Sin respuestas · La Reliquia era X" en las preguntas sin respuestas;
  - una línea corta sobre el % con "provisional" mientras el día siga abierto.

  Sin emojis ni `CrtFrame`. Tests: la lista accesible con el nivel, los puntos y el % de cada respuesta, la pregunta sin respuestas y el aviso de provisional.
- [x] 4.4 Actualizar DESIGN.md: la pantalla final (primera pantalla, piezas de cristal, lista y llegada sin corte). Actualizar también la sección de componentes si `CrtFrame` deja de usarse en resultados.
- [ ] 4.5 Actualizar `e2e/day.spec.ts` para la pantalla final nueva (el año, "Has retrocedido", la lista "Tu partida" con sus respuestas, sin letrero) y verificar con `pnpm test:e2e` contra Supabase local.

## 5. Verificación en el navegador

- [x] 5.1 Verificación en el navegador (verificar-en-navegador), en escritorio (1280 × 800) y móvil (390 × 844 y 360 × 740): jugar un reto completo, comprobar con capturas cada punto y adjuntar las capturas al informe:
  - durante la frenada del último salto, el cielo y la pista cambian de color;
  - el año de la llegada no se mueve al pasar a `/resultados`;
  - la primera pantalla se ve entera, sin letrero;
  - al hacer scroll aparecen el hecho, la lista y el pie;
  - recargar enseña la pantalla ya montada con su época.
- [x] 5.2 Revisar en el navegador las seis épocas antes claras y dos oscuras (los 80 y los 2000). Hay que provocar el año de destino a mano, por ejemplo poniendo el atributo `data-era` en la consola sobre la pantalla final. Comprobar que el cielo, la pista y el texto se leen bien en todas, con capturas en el informe.

## 6. El hecho en la primera pantalla

- [x] 6.1 `ArrivalStage` con dos estados (en el centro y asentada, con `middle` para el hecho) y la subida del año con `layout="position"`. En `ResultsPage`, tras la llegada: el año en el centro, sube 300 ms después de llegar los datos y, al terminar, entran el hecho, lo de abajo y la lista; sin hecho, el año se queda en el centro; directamente, ya asentada. `YearFact` encoge solo la imagen si falta alto y deja de cargarla en diferido. Skeleton con la forma asentada. Tests en `ResultsPage.test.tsx`: tras la llegada, el hecho y "Compartir" no están hasta que el año ha subido; sin hecho, "Compartir" entra con los datos.
- [x] 6.2 Actualizar el spec delta (`Animación de viaje`, `Pantalla final como escenario`), design.md (decisiones 2, 3 y 7) y DESIGN.md, y validar con `openspec validate resultados-vivos --strict`.
- [ ] 6.3 Verificación en el navegador en móvil (390 × 844 y 360 × 740) y escritorio (1280 × 800): tras un reto completo, el año aparece en el centro, sube y entra el hecho; la primera pantalla se ve entera con el hecho, "Compartir", la cuenta atrás y "Tu partida ↓" en el borde; al recargar sale ya asentada.

## Workflow follow-up

- Archivar el cambio cuando el PR esté revisado.
