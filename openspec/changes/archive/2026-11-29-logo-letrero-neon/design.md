# Design

## Context

La cabecera vive en `src/layout/Layout.tsx`: un `<Link to="/">` con `aria-label="Back to Nostalgia: inicio"` que envuelve una `<img>` de `src/assets/logo.webp` (`alt=""`), con la clase `.logo-glow` de `src/index.css` para el halo y el encendido al pasar por encima. El tema se aplica con variables `--color-*` en `@theme`, que cada época redefine con `[data-era]` sobre `<html>`; `--decor: 0` marca las épocas claras. Ya existen la utilidad `text-sun` y la fuente `font-display` (Kanit 900/800 cursiva autoalojada).

Los requisitos están en `specs/brand-header/spec.md`.

## Goals / Non-Goals

**Goals:**

- Que el letrero use los mismos materiales que el resto de la UI: tipografía del sistema, trazo fino luminoso y variables del tema.
- Cero imágenes en la cabecera; nada que descargar aparte de las fuentes, que ya se cargan.

**Non-Goals:**

- Cambiar los iconos de la PWA o el favicon (siguen con su paleta propia; unificarla sería otro cambio).
- Animaciones de parpadeo o de encendido al cargar la página.
- Cambiar los títulos `h1` de las páginas: la portada mantiene su `h1` "El reto de hoy" (oculto a la vista) y el letrero sigue siendo un enlace, no un encabezado.

## Decisions

### 1. Texto HTML con contorno, no SVG con trazados

Las palabras son `<span>` con `font-display` (900 cursiva, mayúsculas), `color: transparent` y `-webkit-text-stroke` en el color del tema; el brillo es un `filter: drop-shadow(...)` en ese mismo color (`currentColor`).

- **Alternativa**: convertir las letras de Kanit en trazados SVG. Da control total del trazo, pero hay que regenerarlos ante cualquier cambio de texto o de fuente y el resultado pesa más que dos palabras de texto. `-webkit-text-stroke` funciona en todos los navegadores actuales (Chrome, Safari, Firefox) y el prototipo en el navegador ya se veía bien.
- El texto se marca con `aria-hidden="true"`; el nombre accesible lo sigue dando el `aria-label` del enlace, así el test "el logo vuelve al inicio" no cambia.

### 2. Colores por palabra desde las variables

"BACK" usa `--color-accent-2` y "NOSTALGIA" `--color-accent`, los dos extremos del degradado `--sun` en el tema base (amarillo y magenta). Así cada época pinta el letrero con sus dos acentos sin tocar nada más.

- **Alternativa**: rellenar con el degradado `--sun`. `--sun` es fijo y no cambia con la época, y un contorno con degradado necesita SVG (`background-clip` no afecta al trazo).

### 3. Flecha de neón y "TO" como conector

Entre las dos palabras van una flecha SVG que apunta a "BACK" (punta, cuerpo y tres franjas inclinadas en la cola) y "TO" en la misma Kanit cursiva, a 0,42 em, como en el logo de referencia. La flecha se dibuja solo con trazo (`fill: none`, `stroke: currentColor`, `vector-effect: non-scaling-stroke`) y lleva la clase `neon-word`, así que comparte halo, encendido y comportamiento en épocas claras con las letras. Va en `--color-accent-2`, como "BACK"; "TO" va en `--color-accent`, como "NOSTALGIA".

- **Alternativa descartada**: un reloj pixelado con la hora y el aviso del próximo reto. Se probó durante la implementación, pero el letrero leía "BACK [reloj] NOSTALGIA" sin el "to", y la referencia de producto pide flecha y "TO".
- **Alternativa descartada**: `<<to` en VT323. Añade una tercera tipografía y se lee como nota al pie.

### 4. Épocas claras: contorno sólido, sin halo

Con `--decor: 0` el halo se ve sucio sobre fondo claro. El filtro de brillo se multiplica por `--decor` (o se anula con un selector `[data-era]` de época clara, lo que resulte más simple al implementar) y el contorno se engrosa ligeramente para mantener el contraste.

### 5. Dos líneas en pantallas estrechas

El DOM tiene dos filas: "BACK" con la flecha y "TO" con "NOSTALGIA". Por debajo de `sm` son dos líneas flex alineadas a la izquierda: la flecha sale de "BACK" hacia la derecha (2,4 em) y "TO" va delante de "NOSTALGIA". Desde `sm` las filas pasan a `display: contents` dentro de un grid de dos filas (`back arrow nostalgia` / `back to nostalgia`), de modo que la flecha queda arriba entre las palabras y "TO" debajo, sin duplicar marcado. El tamaño de letra usa `clamp()`.

### 6. Estado de encendido

`.logo-glow` se sustituye por estilos del letrero: halo más intenso en `a:hover` y `a:focus-visible`, con `transition: filter` solo dentro de `@media (prefers-reduced-motion: no-preference)`, siguiendo el patrón que ya usa `index.css`. El anillo de foco global (`--color-volt`) se mantiene.

## Risks / Trade-offs

- [Las letras perfiladas pierden legibilidad a tamaño pequeño] → El letrero solo se usa grande en la cabecera; se verifica a 360 px en el navegador.
- [El letrero pierde el carácter de "ilustración" del rótulo] → Es la decisión de producto tomada en la exploración: coherencia con el sistema frente a pieza ilustrada.
- [La flecha con "TO" debajo recuerda al logo de una película conocida] → Decisión de producto tomada a sabiendas; el letrero conserva tipografía, trazo de neón y colores propios del sistema.
- [En alguna época, los dos acentos podrían no contrastar bien con el fondo] → Se revisan las épocas en el navegador (resultados con `data-era` forzado) y, si alguna falla, se ajusta su variable en ese tema, no el letrero.
- [`DESIGN.md` toma el rótulo como fuente de la paleta] → Se reescriben esas líneas en este mismo cambio para que la documentación no quede apuntando a un archivo borrado.

## Migration Plan

Cambio solo de frontend. Se despliega con el resto de la web; para volver atrás basta con revertir el commit (la imagen vuelve con él).
