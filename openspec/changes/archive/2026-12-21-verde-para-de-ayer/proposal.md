# Proposal

## Why

En pantalla, "Lo de siempre" es lavanda apagado (`#b9a3d9`) y "De ayer" es blanco lila (`#f7ecff`), pero el texto para compartir ya usa ⬜ para "Lo de siempre" y 🟩 para "De ayer". Además, "De ayer" en blanco casi no se distingue del texto. Con verde para "De ayer" y blanco para "Lo de siempre", la escala de la pantalla coincide con los emojis: blanco, verde, azul, morado y amarillo.

## What Changes

- "De ayer" pasa a verde neón `#39ff88` en todo lo que usa el color de rareza: las estrellas del revelado, las marcas del HUD de `/jugar`, la lista de rarezas de la portada, el punto de color de la lista de resultados y las estadísticas.
- "Lo de siempre" pasa al color que tenía "De ayer", Neon Lilac Ink (`#f7ecff`).
- Los demás niveles (Retro, Vintage, Reliquia), los tamaños de las estrellas y los emojis para compartir no cambian.
- DESIGN.md añade el verde neón a la paleta y actualiza la descripción de la escala de estrellas.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna: las specs no fijan los colores de las rarezas, solo sus nombres y puntos. Es un cambio visual sin cambio de comportamiento (`skip_specs: true`).

## Impact

- `src/index.css`: los valores de `--color-tier-siempre` y `--color-tier-ayer` y el comentario de la escala.
- `DESIGN.md`: el token `neon-green` en la paleta del frontmatter y la entrada "Escala de estrellas".
- Sin cambios de API, datos ni dependencias.
