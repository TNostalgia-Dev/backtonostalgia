# Proposal

## Why

En pantallas anchas los controles de sonido de la cabecera quedan a la derecha de una columna invisible de unos 900 px, sin alinearse ni con el borde de la pantalla ni con el contenido. Parecen flotar a medio camino y cuesta encontrarlos.

## What Changes

- Los controles de sonido (efectos y música) se sitúan pegados al borde derecho de la pantalla, en la misma fila superior de la cabecera, respetando el margen lateral actual.
- En pantallas estrechas no hay cambio visible: los controles ya estaban en el borde.
- No cambia el funcionamiento de los controles (activar/desactivar, persistencia).

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `game-audio`: se añade un requisito sobre la posición de los controles de audio en la cabecera.

## Impact

- `src/layout/Layout.tsx`: contenedor de la fila de controles de la cabecera.
- Sin cambios de API, dependencias ni datos.
