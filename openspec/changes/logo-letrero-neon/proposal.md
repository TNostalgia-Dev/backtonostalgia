# Proposal

## Why

El rótulo de la cabecera (`src/assets/logo.webp`) desentona con el resto de la interfaz. Es una ilustración ráster con contorno oscuro grueso, bisel y extrusión que "refleja luz", mientras que la UI está hecha de trazos finos de neón que "emiten luz". Además, sus colores son fijos y no siguen el tema de cada época en la pantalla de resultados (en las épocas claras sigue viéndose el rótulo synthwave).

## What Changes

- El rótulo ráster se sustituye por un **letrero de neón** construido con texto y SVG: "BACK", "TO" y "NOSTALGIA" en la fuente display del sistema (Kanit 900 cursiva), solo con contorno y un brillo de tubo de neón, con la flecha hacia atrás del rótulo original redibujada también como tubo de neón. Mantiene la composición del rótulo: en escritorio, flecha entre las palabras con "TO" debajo; en móvil, "BACK" con la flecha y debajo "TO NOSTALGIA".
- Los colores del letrero salen de las variables del tema (`--color-*`), así que en la pantalla de resultados el letrero adopta los colores de la época. En las épocas claras se apaga el brillo y el contorno queda sólido para que se lea bien.
- El letrero sigue siendo el enlace al inicio con el mismo nombre accesible ("Back to Nostalgia: inicio").
- En pantallas estrechas el letrero se reparte en dos líneas para no reducirse demasiado.
- Se eliminan `src/assets/logo.webp` y la clase `.logo-glow`.
- `DESIGN.md` deja de tratar la imagen como logo oficial y fuente de la paleta: la fuente de verdad pasa a ser el propio sistema (variables y degradado `--sun`).

## Capabilities

### New Capabilities

- `brand-header`: la marca del juego en la cabecera común: qué muestra, cómo enlaza al inicio, cómo se anuncia a los lectores de pantalla y cómo sigue el tema de la época.

### Modified Capabilities

_(ninguna)_

## Impact

- `src/layout/Layout.tsx`: la `<img>` del rótulo se sustituye por el letrero.
- Componente nuevo para el letrero (`src/components/NeonSign.tsx`), con la flecha en SVG.
- `src/index.css`: estilos del letrero (contorno, brillo, estado al pasar por encima, variante para épocas claras); se elimina `.logo-glow`.
- `src/assets/logo.webp`: se borra (unos 46 KB menos en la carga inicial).
- `DESIGN.md`: sección del North Star y "The Rótulo Rule".
- Tests: el test "el logo vuelve al inicio" de `src/App.test.tsx` debería seguir pasando sin cambios; se añade uno que compruebe que el letrero no usa imagen y lleva las tres palabras.
- Sin cambios en el servidor, las RPC ni las dependencias.
