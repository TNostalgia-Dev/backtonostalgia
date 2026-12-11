---
name: Back to Nostalgia
description: Juego diario de respuestas raras con estética synthwave de neón; los puntos te llevan atrás en el tiempo.
colors:
  midnight-violet: '#0b0418'
  night-glass: '#170a2e'
  neon-lilac-ink: '#f7ecff'
  faded-lavender: '#b9a3d9'
  grid-purple: '#4a2378'
  hot-magenta: '#ff2fb9'
  magenta-shadow-ink: '#1c0012'
  arcade-yellow: '#ffd23f'
  volt-blue: '#4dc9ff'
  warning-red: '#ff5a6a'
  sun-yellow: '#ffe14a'
  sun-orange: '#ff8a1f'
typography:
  display:
    fontFamily: 'Kanit, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(1.875rem, 6vw, 3rem)'
    fontWeight: 900
    lineHeight: 1
    letterSpacing: 'normal'
  numeral:
    fontFamily: 'Kanit, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(4.5rem, 14vw, 8rem)'
    fontWeight: 900
    lineHeight: 1
  headline:
    fontFamily: 'Kanit, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.25rem'
    fontWeight: 800
    lineHeight: 1.4
    letterSpacing: '0.025em'
  title:
    fontFamily: 'Kanit, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(1.5rem, 4vw, 1.875rem)'
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: 'VT323, ui-monospace, monospace'
    fontSize: '1.375rem'
    fontWeight: 400
    lineHeight: 1.35
  label:
    fontFamily: 'Kanit, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: '0.1em'
rounded:
  sm: '4px'
  md: '6px'
  full: '9999px'
spacing:
  xs: '8px'
  sm: '12px'
  md: '20px'
  lg: '24px'
  xl: '32px'
components:
  button-primary:
    backgroundColor: '{colors.sun-orange}'
    textColor: '{colors.magenta-shadow-ink}'
    typography: '{typography.headline}'
    rounded: '{rounded.sm}'
    padding: '12px 24px'
    height: '48px'
  button-secondary:
    backgroundColor: '{colors.night-glass}'
    textColor: '{colors.neon-lilac-ink}'
    rounded: '{rounded.sm}'
    padding: '12px 24px'
    height: '48px'
  button-danger:
    backgroundColor: '{colors.warning-red}'
    textColor: '#000000'
    rounded: '{rounded.sm}'
    padding: '12px 24px'
    height: '48px'
  panel:
    backgroundColor: '{colors.night-glass}'
    textColor: '{colors.neon-lilac-ink}'
    rounded: '{rounded.md}'
    padding: '32px'
  input:
    backgroundColor: '{colors.midnight-violet}'
    textColor: '{colors.neon-lilac-ink}'
    typography: '{typography.body}'
    rounded: '{rounded.sm}'
    padding: '8px 12px'
    height: '48px'
  chip-answer:
    backgroundColor: '{colors.hot-magenta}'
    textColor: '{colors.neon-lilac-ink}'
    rounded: '{rounded.sm}'
    padding: '0 8px'
  toggle-audio-on:
    backgroundColor: 'transparent'
    textColor: '{colors.volt-blue}'
    rounded: '{rounded.full}'
    size: '36px'
  toggle-audio-off:
    backgroundColor: 'transparent'
    textColor: '{colors.faded-lavender}'
    rounded: '{rounded.full}'
    size: '36px'
---

# Design System: Back to Nostalgia

## Overview

**Creative North Star: "La Autopista de Neón"**

Jugar es conducir de noche hacia el pasado. El jugador avanza por una cuadrícula sin fin bajo un cielo violeta con estrellas, y cada punto que gana le aleja un año más. La interfaz es el salpicadero de ese viaje: paneles de cristal oscuro que flotan sobre la carretera, iluminados por tubos de neón magenta y por el mismo degradado amarillo → naranja → rosa del rótulo. El tono es **nocturno, eléctrico y juguetón**: brilla, pero guiña el ojo; nunca es solemne.

Es un sistema oscuro por defecto y de densidad baja: una columna estrecha, pensada para el pulgar, con un solo panel o dos por pantalla y una acción principal clara. El brillo es el recurso de jerarquía: lo que importa (el año de destino, la cuenta atrás, los puntos, el botón de jugar) emite luz; lo demás se queda en violeta apagado.

El rótulo de la cabecera es un letrero de neón hecho con el propio sistema (`src/components/NeonSign.tsx`): "BACK", "TO" y "NOSTALGIA" en Kanit 900 cursiva, solo con contorno y halo de tubo de neón, y una flecha hacia atrás dibujada con el mismo trazo. En escritorio la flecha va entre las palabras con "TO" debajo; en móvil, "BACK" con la flecha y debajo "TO NOSTALGIA". "BACK" y la flecha van en `--color-accent-2`, "TO" y "NOSTALGIA" en `--color-accent`, así que cada época lo repinta; en las épocas claras (`--decor: 0`) pierde el halo y engrosa el trazo. Como un tubo de verdad, cada 4–15 s una pieza (una letra, "TO" o la flecha) chisporrotea un instante, animando solo su opacidad; muy de vez en cuando, y nunca en los primeros 30 s, una letra se funde y se queda con el tubo apagado (22% de opacidad) hasta que el jugador la pulsa tres veces: dos chispazos fallidos, con su zumbido, y al tercero se enciende. Solo hay una fundida a la vez, y la flecha y "TO" nunca se funden. Con movimiento reducido o en las épocas claras, el letrero no parpadea. No hay imagen de logo: la fuente de la paleta son las variables del tema base y su noche synthwave (violeta, magenta, amarillo arcade, azul del portal). Todo color nuevo debe poder encontrarse en ese mundo.

**Key Characteristics:**

- Noche violeta con estrellas fijas y una cuadrícula de neón en perspectiva que avanza hacia el jugador.
- Un único degradado de marca, el del rótulo, reservado para el título de página, el botón principal y el filo de los paneles.
- Brillo de neón como jerarquía: solo lo importante emite luz.
- Títulos en sans pesada y cursiva (Kanit), como las letras del rótulo; texto en VT323, la fuente de terminal pixel.
- Las épocas de la pantalla de resultados redefinen los colores; el sistema funciona por variables.

## Colors

Una noche violeta casi negra, iluminada por magenta, amarillo arcade y un azul eléctrico, todo sacado del rótulo.

### Primary

- **Hot Magenta** (`hot-magenta`): el neón principal. Color de acento (`--color-accent`): borde y resplandor de paneles, foco de campos, avisos de "Ya la tienes", cifras de puntos y año de destino, enlace activo del pie y selección de texto.

### Secondary

- **Arcade Yellow** (`arcade-yellow`): el éxito y la recompensa (`--color-accent-2`). Respuesta aceptada, la Reliquia, la cuenta atrás en marcha y las palabras clave del texto ("un año atrás").

### Tertiary

- **Volt Blue** (`volt-blue`): el azul eléctrico del portal (`--color-volt`). Solo para el anillo de foco del teclado y los interruptores de sonido activos. No es un color de contenido.
- **Sun Gradient** (`sun-yellow` → `sun-orange` → `hot-magenta`, 100°, expuesto como `--sun`): el degradado del rótulo. Título de página, relleno del botón principal, filo superior de cada panel y línea del pie.

### Neutral

- **Midnight Violet** (`midnight-violet`): fondo de la página y de los campos de texto.
- **Night Glass** (`night-glass`): superficie de paneles y chips.
- **Neon Lilac Ink** (`neon-lilac-ink`): texto principal.
- **Faded Lavender** (`faded-lavender`): texto secundario, etiquetas, interruptores apagados.
- **Grid Purple** (`grid-purple`): bordes y divisores en reposo, y la pista de la barra de scroll.
- **Warning Red** (`warning-red`): errores, respuesta no válida, últimos segundos y el botón de borrar datos.
- **Magenta Shadow Ink** (`magenta-shadow-ink`): texto sobre el degradado o sobre el magenta.

### Named Rules

**The Rótulo Rule.** Ningún color entra en el sistema si no se puede señalar en el tema base o en su noche de neón. Nada de verdes, turquesas ni grises neutros en el tema base.

**The One Sun Rule.** El degradado del rótulo aparece como mucho en tres sitios por pantalla: el título, la acción principal y el filo de los paneles. Si cuesta encontrar el botón de jugar, sobra degradado.

**The Era Override Rule.** La pantalla de resultados sustituye toda la paleta por la de la época alcanzada (`[data-era]` en `<html>`). Todo componente usa las variables `--color-*`, nunca hex fijos, para heredar el tema de la época. En las épocas claras, `--decor: 0` apaga cielo y cuadrícula.

## Typography

**Display Font:** Kanit, en 900 y 800 cursiva (con ui-sans-serif)
**Body Font:** VT323 (con ui-monospace)
**Label Font:** Kanit 600

**Character:** La sans pesada y cursiva repite el empuje de las letras del rótulo, como si estuvieran en marcha. VT323 aporta el texto de terminal de los 80 y mantiene la nostalgia en la lectura. Las fuentes se alojan en el proyecto con Fontsource, sin CDN (RGPD).

### Hierarchy

- **Display** (900 cursiva, 1.875rem → 3rem, line-height 1, mayúsculas): el título de cada página, relleno con el degradado del rótulo y centrado en su propio panel.
- **Numeral** (900 cursiva, 4.5rem → 8rem, con brillo de neón): el año del viaje y el de destino. Cifras tabulares mientras cuentan.
- **Headline** (800 cursiva, 1.25rem, tracking 0.025em, mayúsculas): títulos de sección dentro de los paneles y texto de botones (1rem).
- **Title** (600 redonda, 1.5rem → 1.875rem, line-height 1.375): el enunciado de la pregunta. Sin mayúsculas, porque se lee rápido con el reloj en marcha.
- **Body** (400, 1.375rem, line-height 1.35): todo el texto. Respuestas, chips y avisos van de 1.125rem a 1.5rem.
- **Label** (600, 0.875rem, tracking 0.1em, mayúsculas): etiquetas de campos, la época sobre el año, "Viajando en el tiempo…".

### Named Rules

**The Slant Rule.** La cursiva es para lo que se mueve o se grita: títulos, botones y cifras. El enunciado de la pregunta y el texto de lectura van siempre en redonda.

**The Loaded Weights Rule.** Solo se cargan Kanit 600 redonda, 800 cursiva y 900 cursiva. Cualquier otra combinación la sintetiza el navegador y se ve mal; añade antes el fichero de Fontsource.

## Layout

La cabecera es una banda más ancha que el contenido (56rem como máximo): arriba a la izquierda, el botón "Inicio" (fuera de la portada y de `/jugar`); arriba a la derecha, los interruptores de sonido; debajo, el rótulo centrado (36rem como máximo). Debajo va una sola columna centrada de 42rem como máximo, con márgenes de 16px en móvil y 24px desde 640px, que empieza 20px por debajo del rótulo y separa contenido y pie 32px. Dentro de una página, el título visible va centrado en su propio panel, que solo lo contiene a él, y ese panel y los de contenido se separan 24px (en inicio el título solo existe para lectores de pantalla, no hay panel de título y el primer panel va directamente bajo el rótulo); dentro de un panel, los grupos van a 12–20px. Los paneles tienen 20px de relleno en móvil y 32px desde 640px.

El cielo y la cuadrícula son fijos y cubren la ventana. El cielo tiene dos capas de estrellas: unas tenues fijas y 46 (`Starfield`) que titilan cada una a su ritmo (2,5–6,5 s, entre el 20% y el 100% de opacidad), algunas con halo. Además, dos estrellas fugaces cruzan en diagonal cada 11 y 17 s, como las estelas del rótulo. Solo se animan la opacidad y el transform, y con movimiento reducido todo se queda quieto. La cuadrícula ocupa el 36% inferior y la dibuja un canvas (`NeonRoad`) en perspectiva (celdas de 56px en el borde inferior, filas cada 28px), fundida en elipse desde el centro del borde inferior (`radial-gradient(ellipse 65% 100% at 50% 100%)`), así que se apaga hacia los lados y hacia el horizonte. Las estrellas que titilan se quedan por encima de la carretera (hasta el 58% del alto). No se hace con CSS: una capa inclinada con `rotateX` hace parpadear las líneas lejanas al moverse.

## Elevation & Depth

La profundidad es luz, no sombra. Los paneles flotan sobre la carretera con un resplandor magenta difuso debajo, un filo de luz blanca muy sutil arriba y una sombra negra corta para separarlos del fondo. Los botones brillan desde abajo. Nada usa sombras duras desplazadas.

### Shadow Vocabulary

- **Panel glow** (`inset 0 1px 0 rgb(255 255 255 / 0.06), 0 20px 50px -22px <accent 60%>, 0 10px 24px -14px rgb(0 0 0 / 0.7)`): todo panel (`.crt`).
- **Sun edge** (`0 2px 14px rgb(255 47 185 / 0.55)`): el filo de degradado de 2px sobre cada panel, del 10% al 90% del ancho.
- **Neon shadow** (`0 8px 24px -8px <accent 75%>, inset 0 1px 0 rgb(255 255 255 / 0.28)`): botones principal y de peligro (utilidad `neon-shadow`).
- **Neon text** (`0 0 6px <currentColor 65%>, 0 2px 22px <currentColor 45%>`): cifras grandes, cuenta atrás, "¡Encontraste la Reliquia!" (utilidad `neon-text`).
- **Focus field** (`0 0 0 1px <accent>, 0 6px 20px -6px <accent 70%>`): campo de texto con foco.

### Named Rules

**The Glow Is Hierarchy Rule.** Solo emite luz lo que el jugador debe mirar ahora: el año, la cuenta atrás, los puntos, la acción principal y la Reliquia. Si todo brilla, nada destaca.

## Shapes

Esquinas casi rectas: 4px en botones, campos y chips, y 6px en paneles. La única forma redonda es el grupo de los interruptores de sonido: una píldora de cristal con dos botones circulares. Los bordes son de 1px y toman el color de acento con transparencia. Los paneles mantienen las líneas de barrido CRT (franjas de 1px cada 3px) y una viñeta suave encima del contenido.

## Components

### Buttons

Llamativos y con empuje: parecen letreros encendidos.

- **Shape:** esquinas casi rectas (4px), 48px de alto como mínimo y relleno de 12px × 24px.
- **Primary:** relleno con el degradado del rótulo, texto en Magenta Shadow Ink en Kanit 800 cursiva mayúscula de 1rem, con resplandor _neon shadow_.
- **Hover / Active:** sube 2px, con más brillo y saturación (200ms ease-out). Al pulsar vuelve a su sitio.
- **Secondary:** cristal oscuro con borde magenta de 1px y un resplandor interior magenta. Al pasar por encima se tiñe de magenta al 15%.
- **Danger:** relleno Warning Red con texto negro y el mismo resplandor.
- **Disabled:** al 50% de opacidad y sin interacción.

### Chips

- **Respuesta aceptada:** magenta al 10% con borde magenta al 40%, en VT323 de 1.25rem.
- **Desglose de resultados:** magenta al 5% con borde al 30%, más el nivel y el porcentaje en Faded Lavender y Arcade Yellow.
- **Reliquia revelada:** amarillo al 10% con borde Arcade Yellow, texto amarillo, resplandor amarillo y pulso (solo con motion-safe).

### Cards / Containers

- **Corner Style:** 6px.
- **Background:** degradado vertical de Night Glass a Midnight Violet, ambos casi opacos para que el cielo apenas se transparente.
- **Shadow Strategy:** _panel glow_ y _sun edge_ (ver Elevation & Depth).
- **Border:** 1px, mezcla de magenta al 35% con Grid Purple.
- **Internal Padding:** 20px en móvil y 32px desde 640px.
- No se anidan paneles dentro de paneles.
- **Title panel:** el título visible de cada página va solo en un panel, centrado y ajustado al texto para que el degradado lo cubra entero. Si la página oculta su título, no hay panel.

### Inputs / Fields

- **Style:** fondo Midnight Violet al 70%, borde de 1px en Grid Purple, esquinas de 4px, 48px de alto y texto VT323 de 1.5rem. El cursor es magenta.
- **Focus:** borde magenta con _focus field_.
- **Error:** borde Warning Red y una sacudida de 6px (0.3s, solo motion-safe).
- **Disabled:** al 50% de opacidad.

### Navigation

- **Header:** el rótulo es el letrero de neón, centrado; no es un enlace ni cambia al pasar el puntero (solo la letra fundida muestra el puntero de pulsar). Para volver a la portada, arriba a la izquierda va el botón "Inicio": una pastilla igual que la del interruptor de sonido (borde Line al 80%, fondo al 60% con desenfoque), con un chevron y "INICIO" en Kanit 800 cursiva, Faded Lavender en reposo y Neon Lilac Ink al pasar por encima. No aparece en la portada ni durante el reto; los errores de `/jugar` ofrecen "Volver al inicio" junto a "Reintentar".
- **Sonido:** una píldora de cristal (Midnight Violet al 60%, borde Grid Purple, desenfoque) con un solo botón circular de 28px en móvil y 36px desde 640px y el icono de trazo de 1.75px de un altavoz. Encendido, en Volt Blue con fondo y resplandor azul; apagado, en Faded Lavender cruzado por una barra. El nombre accesible es "Sonido", con `aria-pressed`.
- **Footer:** separado por una línea de 1px con el degradado del rótulo. Los enlaces son texto subrayado (1px): Faded Lavender en reposo, Neon Lilac Ink al pasar por encima y magenta en la página activa.

### Countdown

El reloj de la pregunta: Kanit 900 cursiva con cifras tabulares (2.25rem → 3rem) y brillo de neón. Va en Arcade Yellow y cambia a Warning Red con pulso en los últimos 10 segundos.

### Account Code

El código de cuenta recién creado en "Tu cuenta". No es un panel: es un bloque dentro del panel, como los avisos.

- **Bloque:** fondo Midnight Violet al 70%, igual que los campos, con borde de 1px en Arcade Yellow al 60% y esquinas de 4px.
- **Contenido:**
  - la etiqueta "Tu código de cuenta" en Kanit seminegrita en mayúsculas;
  - el código en VT323 de 2.25rem en Arcade Yellow, con espaciado ancho y sin brillo;
  - el botón secundario "Copiar";
  - el aviso magenta de que no se puede recuperar.
- Arcade Yellow porque el código es una recompensa que el jugador se lleva. No brilla porque no es lo que hay que mirar mientras se juega (The Glow Is Hierarchy Rule).

### Travel Counter

El momento estrella: el año baja desde el actual hasta el de destino en Numeral magenta con brillo, debajo de la etiqueta "Viajando en el tiempo…". Con movimiento reducido se salta directamente al resultado.

## Do's and Don'ts

### Do:

- **Do** usa siempre las variables `--color-*` y `--sun`, para que las épocas de resultados puedan repintar la pantalla.
- **Do** reserva el degradado del rótulo para el título, la acción principal y el filo de los paneles (The One Sun Rule).
- **Do** haz que brille solo lo que el jugador debe mirar ahora (The Glow Is Hierarchy Rule).
- **Do** usa Kanit cursiva para títulos, botones y cifras, y VT323 para leer.
- **Do** respeta `prefers-reduced-motion`: la cuadrícula se queda quieta y no hay pulsos, sacudidas ni animación del viaje.
- **Do** tematiza también lo que pinta el navegador: selección, cursor, scroll y foco (Volt Blue, 2px, separado 3px).

### Don't:

- **Don't** vuelvas a un logo en imagen: el rótulo es el letrero de neón en texto, para que siga a las épocas y se vea nítido a cualquier tamaño.
- **Don't** cargues fuentes, imágenes ni scripts de terceros (RGPD): las fuentes salen de Fontsource y van en el bundle.
- **Don't** uses sombras duras desplazadas (`4px 4px 0`) ni bordes gruesos de pixel art: eran del tema ámbar anterior.
- **Don't** introduzcas colores que no estén en el rótulo, como verde, turquesa o gris frío, en el tema base.
- **Don't** pongas el enunciado de la pregunta en mayúsculas ni en cursiva: se lee contra reloj.
- **Don't** anides paneles ni pongas un borde grueso de color en un solo lado de un bloque.
