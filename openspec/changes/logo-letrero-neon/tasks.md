# Tasks

## 1. Letrero de neón

- [x] 1.1 Crear la flecha de neón en SVG (punta hacia la izquierda, cuerpo y tres franjas en la cola), solo con trazo en `currentColor` y la clase `neon-word` para compartir halo y encendido. Verificar en el navegador que se ve perfilada como las letras.
- [x] 1.2 Crear el letrero ("BACK", flecha, "TO", "NOSTALGIA") con `font-display` 900 cursiva en mayúsculas, solo contorno (`-webkit-text-stroke`), "BACK" y la flecha en `--color-accent-2`, "TO" y "NOSTALGIA" en `--color-accent`, "TO" a 0,42 em; piezas con `aria-hidden`. Dos filas en móvil ("BACK" + flecha / "TO NOSTALGIA") y, desde `sm`, un grid con la flecha entre las palabras y "TO" debajo; tamaño con `clamp()`. Verificar con `pnpm typecheck`, `pnpm lint` y en el navegador a 360 px y en escritorio.
- [x] 1.3 En `src/layout/Layout.tsx`, sustituir la `<img>` del rótulo por el letrero dentro del mismo `<Link>` (mismo `aria-label`). Verificar que el test "el logo vuelve al inicio" de `src/App.test.tsx` sigue pasando y añadir uno que compruebe que la cabecera no contiene ninguna `<img>` y lleva el texto "Back", "to" y "Nostalgia".

## 2. Estados y épocas

- [x] 2.1 En `src/index.css`, sustituir `.logo-glow` por los estilos del letrero: halo más intenso en `a:hover` y `a:focus-visible`, con la transición solo dentro de `@media (prefers-reduced-motion: no-preference)`. Verificar en el navegador el encendido al pasar el puntero y con Tab (anillo de foco visible).
- [x] 2.2 En las épocas claras (`--decor: 0`), quitar el halo y engrosar el contorno de letras y flecha. Verificar en el navegador forzando `data-era` en `<html>` con al menos 1980s, 2010s y 1850-1899 que el letrero se lee bien y usa los acentos de cada época, y que al volver a la portada recupera el tema base.

## 3. Limpieza y documentación

- [x] 3.1 Borrar `src/assets/logo.webp` y cualquier referencia que quede (imports, `.gitignore`, `.prettierignore` si la nombran). Verificar con `pnpm build` y una búsqueda sin resultados de `logo.webp` en el repo.
- [x] 3.2 Actualizar `DESIGN.md` y `PRODUCT.md`: dejan de citar la imagen como logo oficial y fuente de la paleta, y describen el letrero de neón (tipografía, flecha y "TO", colores por variable, comportamiento en épocas claras). Verificar releyendo que no queda ninguna mención a `logo.webp`.

## 4. Integración

- [x] 4.1 Ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`, y comprobar en el navegador la cabecera en la portada, `/cuenta` y resultados, a 360 px y en escritorio, sin desbordes.
