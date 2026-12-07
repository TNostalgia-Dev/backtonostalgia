# Proposal

## Why

`pnpm content:check` imprime 5085 avisos para revisar a mano, y nadie puede revisarlos. Hay dos motivos:

- **Formas repetidas:** desde que el generador añade el singular y el plural como alias, una misma pareja de respuestas sale varias veces: "Temor" ~ "Terror", "Temores" ~ "Terrores"... Los 5037 avisos de formas casi iguales son, en realidad, 3375 parejas de respuestas; hay una pareja con 11 avisos.
- **Días cerrados:** salen también los de días ya jugados, que no se pueden cambiar. Son 517 avisos de días anteriores al 8 de diciembre.

Con tantos avisos, los que importan se pierden.

## What Changes

- **Un aviso por pareja de respuestas:** el validador emite un solo aviso por cada pareja de respuestas distintas con formas casi iguales. El aviso cita la pareja de formas más parecida y cuántas más hay ("y 3 parejas de formas más").
- **Solo los días que aún se pueden cambiar:** por defecto, `content:check` y `content:push` muestran solo los avisos de los días posteriores al día de juego en curso. Con `--todos`, los de todos los días. Los errores se siguen comprobando en todos los días.
- **Resumen por día:** antes del detalle, una línea por día con su número de avisos, para ver de un vistazo qué días hay que revisar.
- Los avisos de plural en -ces sin su singular y los de palabras generales no cambian.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `answer-input`: dos requisitos nuevos sobre los avisos de revisión del contenido.
  - "Un aviso por pareja de respuestas".
  - "Avisos de los días que aún se pueden cambiar".

  "Avisos de revisión del contenido" no cambia: qué se avisa sigue igual; cambian cuántos avisos salen y de qué días.

## Impact

- **Validador:** `scripts/content/schema.ts` (`reviewWarnings`) y sus tests.
- **Salida de los comandos:** `scripts/content/load.ts` (`printWarnings`), `scripts/content/check.ts` y `scripts/content/push.ts` (opción `--todos`), y sus tests.
- **Documentación:** `README.md`, en la sección de `content:check` y `content:push`.
- **Dependencia:** se aplica y se archiva después de `sugerencias-mas-precisas`, que cambia el umbral de las formas casi iguales; las cifras de este cambio se miden con el umbral nuevo. Los dos cambios añaden requisitos distintos y no modifican el mismo bloque de la spec.
- Sin cambios en la base de datos ni en el juego.
