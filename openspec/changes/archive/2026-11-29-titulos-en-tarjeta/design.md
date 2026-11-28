# Design

## Context

Todas las pantallas pintan su título con `Page` (`src/components/Page.tsx`): un `<section className="flex flex-col gap-6">` con el `<title>` de la pestaña y un `<h1>` que, visible, lleva `font-display text-sun self-start pr-2 text-3xl … sm:text-5xl` y, con `hideTitle`, solo `sr-only`. Los paneles de neón son `CrtFrame` (`.crt` en `src/index.css`): relleno 20/32 px, filo superior con el degradado `--sun` (`::before`) y una capa de barrido encima del contenido (`::after`, `z-index: 10`).

Dos detalles del título actual condicionan el cambio:

- `text-sun` pinta el degradado con `background-clip: text` sobre la caja del `<h1>`. Por eso el `<h1>` va con `self-start`, ajustado al texto: si ocupara todo el ancho, el degradado se repartiría por la tarjeta y un título corto quedaría en un solo tramo de color.
- `pr-2` evita que la cursiva de la última letra se salga de la caja recortada del degradado.

## Goals / Non-Goals

**Goals:**

- Un único punto de cambio (`Page`) para que todos los títulos visibles salgan igual.
- Mantener intacto el aspecto del texto del título (tamaño, tipografía, degradado, sombra).

**Non-Goals:**

- Cambiar `CrtFrame` ni el estilo `.crt`.
- Tocar el código de las pantallas o sus tarjetas de contenido.
- Revisar qué pantallas ocultan el título: se respeta el `hideTitle` que ya tiene cada una.

## Decisions

### Tarjeta en `Page`, no opción nueva

`Page` envuelve el `<h1>` visible en un `CrtFrame`; con `hideTitle` deja el `<h1>` `sr-only` como hoy, sin tarjeta. No se añade ninguna prop: el usuario quiere que todos los títulos visibles vayan igual, y una opción `framed` solo serviría para dejar pantallas con el estilo antiguo.

Alternativa descartada: poner la tarjeta en cada pantalla. Duplica marcado en seis sitios y es fácil olvidar una nueva.

### El `<h1>` sigue ajustado al texto, centrado en la tarjeta

El `CrtFrame` del título es un contenedor flex en columna con `items-center` y `text-center`, y el `<h1>` cambia `self-start pr-2` por un relleno simétrico (`px-2`). Así la caja del degradado sigue midiendo lo que el texto, el título queda centrado y la cursiva no se recorta. `text-center` cubre el caso de un título que salte a dos líneas en móvil.

Alternativa descartada: `<h1>` a todo el ancho con `text-center`. Estiraría el degradado por toda la tarjeta (ver Context).

### Relleno estándar del panel

La tarjeta usa el relleno por defecto de `CrtFrame` (20 px en móvil, 32 px desde 640 px), igual que el resto de paneles según `DESIGN.md`. No se reduce con clases: `p-5` y un `py-*` añadido compiten en la misma capa de Tailwind y el resultado depende del orden de las utilidades, no del `className`.

### Estructura y accesibilidad

El `<h1>` sigue siendo el primer hijo visible de la `<section>` y el único `h1` de la página; la tarjeta es un `div` sin rol. Los tests que buscan el encabezado por rol (`getByRole('heading', { level: 1, name })`) y los que comprueban `sr-only` en los títulos ocultos no cambian. La separación título/contenido sigue siendo el `gap-6` (24 px) de la `<section>`.

## Risks / Trade-offs

- [Degradado del título y filo `--sun` de la tarjeta juntos] → Ambos ya están permitidos por "The One Sun Rule" de `DESIGN.md` (título, acción principal y filo de los paneles); se comprueba en el navegador que la tarjeta no compite con el botón principal.
- [La capa de barrido `.crt::after` queda encima del título] → Es lo mismo que ya pasa con todo el texto de los paneles; se comprueba que el título se sigue leyendo bien.
- [Las pantallas de error, el 404 y Tu cuenta ganan altura antes del contenido] → Asumido: es el precio de un estilo uniforme, elegido por el usuario.
- [`DESIGN.md` describe el título suelto] → Se actualiza en las secciones Layout y Typography.
