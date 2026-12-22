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
  neon-green: '#39ff88'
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

El rótulo de la cabecera es un letrero de neón hecho con el propio sistema (`src/components/NeonSign.tsx`): "BACK", "TO" y "NOSTALGIA" en Kanit 900 cursiva, solo con contorno y halo de tubo de neón, y una flecha hacia atrás dibujada con el mismo trazo. Siempre en dos líneas: "BACK" con la flecha y debajo "TO NOSTALGIA" (de 40 a 56px en móvil según el ancho, 72px desde 640px). Al aparecer, las piezas se encienden en orden, de "BACK" a "NOSTALGIA" (55ms entre una y otra), cada una con un chispazo seco antes de quedarse encendida; todo está encendido en 1,35s. Cada 9s una sombra recorre la flecha de la cola a la punta (110ms por tramo), como un letrero secuencial. "BACK" y la flecha van en `--color-accent-2`, "TO" y "NOSTALGIA" en `--color-accent`, siempre con los colores del tema base: la pantalla final, que es la única con tema de época, no lleva letrero. Como un tubo de verdad, cada 4–15 s una pieza (una letra, "TO" o la flecha) chisporrotea un instante, animando solo su opacidad; muy de vez en cuando, y nunca en los primeros 30 s, una letra se funde y se queda con el tubo apagado (22% de opacidad) hasta que el jugador la pulsa tres veces: dos chispazos fallidos, con su zumbido, y al tercero se enciende. Solo hay una fundida a la vez, y la flecha y "TO" nunca se funden. Con movimiento reducido, el letrero no parpadea. No hay imagen de logo: la fuente de la paleta son las variables del tema base y su noche synthwave (violeta, magenta, amarillo arcade, azul del portal). Todo color nuevo debe poder encontrarse en ese mundo.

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

- **Volt Blue** (`volt-blue`): el azul eléctrico del portal (`--color-volt`). Solo para el anillo de foco del teclado, los interruptores de sonido activos y la estrella "Retro" del revelado. No es un color de texto corrido.
- **Escala de estrellas** (`--color-tier-*`, `--star-*`): la rareza como luz, de menos a más: Neon Lilac Ink a 5px ("Lo de siempre"), Neon Green (`neon-green`, `#39ff88`) a 6px ("De ayer"), Volt Blue a 7px ("Retro"), Hot Magenta a 8px ("Vintage") y Arcade Yellow a 9px ("Reliquia"): 1px más por nivel; en móvil (menos de 640px), de 4 a 8px. El color y el halo marcan la diferencia; los colores son los de los emojis al compartir (⬜🟩🟦🟪🟨). El texto de cada respuesta, a 15px (18px desde 640px). Sustituye a los emojis de nivel en la portada, en `/jugar`, en la lista de resultados y en las estadísticas; los emojis solo quedan en el texto para compartir.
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

**The Era Override Rule.** La pantalla de resultados sustituye toda la paleta por la de la época alcanzada (`[data-era]` en `<html>`). Todo componente usa las variables `--color-*`, nunca hex fijos, para heredar el tema de la época. Todas las épocas son nocturnas: el cielo, sus estrellas y la autopista se ven siempre, y la época los tiñe con suavidad. Cada época declara solo su paleta (`bg`, `surface`, `ink`, `muted`, `line`, `accent`, `accent-ink`, `accent-2`); una regla común deriva de ella las variables del escenario: `--road-1` y `--road-2` (líneas verticales y horizontales de la autopista, `accent` al 75% y `accent-2` al 70%) y `--glow-top` y `--glow-horizon` (resplandor de arriba y del horizonte, `accent` al 24% y `accent-2` al 20%). En el tema base son el violeta y el magenta de siempre. Las épocas que antes eran claras pasan a una noche con su carácter, con contraste AA en todo el texto:

| Época     | Noche                         | bg        | ink       | accent    | accent-2  |
| --------- | ----------------------------- | --------- | --------- | --------- | --------- |
| 2010s     | Diseño plano, de noche        | `#10141c` | `#f4f1ea` | `#ff5a5f` | `#19c2b0` |
| 1960s     | Pop art, de noche             | `#1a1030` | `#fdf3e1` | `#ff4f5e` | `#ff9f1c` |
| 1950s     | Cafetería americana, de noche | `#0d1f24` | `#e8f6f3` | `#ff6b86` | `#4fd1e8` |
| 1910s     | Sepia nocturno                | `#1c150e` | `#ece3d0` | `#d98b6c` | `#a3b48a` |
| 1900s     | Placa antigua                 | `#1d160c` | `#f1e6cf` | `#e0a458` | `#9fb38a` |
| Siglo XIX | Farolas de gas                | `#17130d` | `#e9dcc0` | `#f2b84b` | `#c9c1ad` |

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

El cielo y la cuadrícula son fijos y cubren la ventana. El cielo tiene dos capas de estrellas: unas tenues fijas (CSS) y hasta 120 que dibuja un canvas (`Starfield`, una por cada 9000 px² de ventana) y que titilan cada una a su ritmo (2,5–6,5 s, entre el 20% y el 100% de opacidad). Además, dos estrellas fugaces cruzan en diagonal cada 11 y 17 s, como las estelas del rótulo. En el salto entre preguntas, las estrellas vienen hacia el jugador desde el punto de fuga del horizonte y se estiran en estelas (ver Movimiento del escenario). Con movimiento reducido todo se queda quieto. La cuadrícula ocupa el 36% inferior y la dibuja un canvas (`NeonRoad`, con los colores `--road-1` y `--road-2` del tema) en perspectiva (celdas de 56px en el borde inferior, filas cada 28px), fundida en elipse desde el centro del borde inferior (`radial-gradient(ellipse 65% 100% at 50% 100%)`), así que se apaga hacia los lados y hacia el horizonte. Las estrellas que titilan se quedan por encima de la carretera (hasta el 58% del alto). No se hace con CSS: una capa inclinada con `rotateX` hace parpadear las líneas lejanas al moverse.

Por la autopista circula un coche: un DeLorean visto desde detrás, la ilustración `public/delorean.webp` (recortada y reducida a 320px desde `docs/delorean-original.png`), con un halo en `--color-accent`. Es la única imagen del escenario y conserva sus colores en todas las épocas; su halo y su estela sí cambian. Lo dibuja otro canvas (`DeLorean`) a media autopista, centrado, con un ancho de `clamp(44px, 7vw, 84px)` estable, con un traqueteo de vez en cuando: en un 60% de los tramos de 2,5s, en un momento al azar, vibra 220ms a 25Hz, empezando en 1,5px y apagándose. Cielo, autopista y coche van en una sola capa fija (`.scene`, `z-index: -1`, sin eventos de puntero, oculta al lector de pantalla) para que tiemblen juntos en el salto sin mover el contenido; el destello queda fuera. `DeLorean` publica en `<html>` la caja del coche en reposo (`--car-top` y `--car-bottom`, en px de la ventana).

La primera pantalla de la portada se reparte en dos huecos alrededor del coche:

- **Cielo:** de alto fijo, desde el letrero hasta `--car-top`, con el texto a un tercio de su hueco libre (más cerca del letrero que del coche), en Body de 1.5rem a 1.875rem. Muestra el lema ("3 temas · 1 minuto por tema" en tinta y "cuanto más rara la respuesta, más atrás viajas" en `--color-accent-2`). Con el reto completado lo sustituye "El próximo reto empieza en" y, debajo, la cuenta atrás en Kanit 800 cursiva de 2.25rem con brillo, también en pantallas grandes. También van aquí el aviso de día sin reto y los errores.
- **Suelo:** desde `--car-bottom` hasta el borde inferior. La acción principal ("Jugar", "Seguir jugando", "Ver tus resultados" o "Reintentar") va centrada entre el coche y "Cómo se juega ↓", a 20px como mínimo de cada uno: con sitio se separa del coche (unos 34px en un móvil de 844px de alto) y siempre está en el mismo sitio, en la zona del pulgar. En pantallas bajas, donde no cabe, "Cómo se juega" pasa bajo el pliegue y el botón se queda a 20px del coche.

Sobre la autopista no va texto, solo el botón: su degradado opaco se lee sobre la cuadrícula, y el VT323 no.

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

### Escenario de juego (`/jugar`)

Sin letrero ni pie: la pantalla es el cielo, la autopista y tres piezas de cristal (`--glass`, borde `--glass-line`, 6px), sin degradado de marca.

- **HUD:** arriba, tres pastillas: el año alcanzado (Kanit 900 cursiva, cifras tabulares, Arcade Yellow con brillo), tres marcas de pregunta (la de cada pregunta cerrada en el color de su mejor estrella, apagada sin aciertos) y los puntos (tinta, "pts" en Faded Lavender). Van juntos y centrados; desde 1024px se reparten a lo ancho de la tarjeta del enunciado (42rem), que antes chocaría con el botón de sonido: el año en su borde izquierdo, las marcas en el centro y los puntos en el derecho. En el salto, año y puntos ruedan juntos hasta el nuevo valor y la marca toma su color.
- **Tarjeta del enunciado:** arriba, justo debajo del HUD; cristal con el enunciado en Title redonda. Durante la lectura, bajo la tarjeta, "Empieza en" en texto de cuerpo (Faded Lavender) y la cuenta 3, 2, 1 en grande en el centro de la pantalla (Kanit 900 cursiva, Arcade Yellow con brillo, 9rem; 12rem en pantallas grandes): cada número entra en 160ms y, a mitad de su segundo, se agranda y se apaga, de modo que se ha ido antes de que salga el siguiente (900ms en total). Tras el 1, al empezar el reloj, "¡YA!" con la misma animación (7rem; 10rem en pantallas grandes); no sale al volver a una pregunta ya empezada. Es decorativa: el lector de pantalla oye "Empieza en N". Con movimiento reducido, el número cambia sin animación. Al empezar el reloj, "Empieza en" se apaga (250ms).
- **Dock:** una fila abajo: anillo de tiempo (SVG, Arcade Yellow, con los segundos en el centro), campo y botón principal, con una barra de tiempo de 2px bajo el campo y el contador de respuestas. En los últimos 10 s el anillo, el borde del campo y la barra pasan a Warning Red y los bordes de la pantalla se tiñen de rojo.

### Movimiento del escenario

Un solo momento de autor: **el salto**. Al pulsar "Viajar", las estrellas de las respuestas se retiran de una en una en el orden en que se encendieron (se encogen y apagan en 250ms, cada 80ms, todo en menos de 1,2s). Después, el cielo acelera con ease-in en 1,6s y se mantiene en estelas a toda velocidad 0,5s + 75ms por año (hasta 3,8s): ese tramo es el protagonista; el año y los puntos del HUD ruedan con la misma curva y duración. Todo lo mueve una única velocidad compartida (`warp`, de 0 a 1; un salto de 25 años o más llega a 1):

- Las estrellas se estiran en estelas radiales finas, cada una con su velocidad y su largo; un 15% se queda en punto. Con velocidad entran más estrellas en el cielo.
- Desde `warp` 0,6 la autopista se apaga (del todo en 0,9) y las estelas del túnel llenan la parte baja: sensación de agujero negro.
- Solo si la autopista se ha apagado (12 años o más), el pico acaba en un destello radial blanco y lila (90ms de subida, 350ms de bajada), tanto más intenso cuanto más apagada está.
- Tras el pico, la velocidad frena en 1000ms (deprisa al principio, suave al final): las estelas se acortan hasta volver a puntos y la autopista reaparece. Entonces entra la siguiente pregunta.
- El coche protagoniza el salto, como el cohete de One in a Moon: casi no se mueve, y es el mundo el que pasa. En la carretera, de sus escapes (los dos bloques rectangulares de encima de los pilotos) sale una estela de partículas que asoma por debajo del coche (`--road-2`) que crece con la velocidad. Al despegar se corta: en vuelo, los bloques se iluminan enteros, de naranja a amarillo y parpadeando, y cada uno deja una estela de luz continua, por encima del coche, que sigue su recorrido. La estela tiene un halo rosa y un núcleo amarillo, con los colores del fuego, y se estrecha y se apaga en 380ms mientras deriva hacia la cámara.
  - **Salto corto (sin destello):** se queda en la carretera, con un temblor fino. De cada rueda sale una estela fina (1,5px, `--color-accent-2`, con degradado hasta transparente) hacia el borde inferior, abriéndose como las líneas de la autopista y más larga cuanto más rápido va. Se apaga en cuanto el coche despega, así que en el salto largo no se ve.
  - **Salto largo (con destello):** despega mientras acelera hasta el 45% del alto, un 30% más grande, y desde ahí se va alejando: se hace más pequeño sin parar, hasta el 45% de ese tamaño. Serpentea al azar alrededor del centro a velocidad constante (0,24 anchos/s), siempre en curva y sin tramos rectos: dos ondas lentas con fases al azar le dan un giro de hasta 3 rad/s, con 0,18s de inercia, y si se aleja del centro vuelve hacia él girando hasta 5 rad/s. Vuela en un plano visto en perspectiva: lo vertical se ve a 0,45, así que las curvas son amplias sin subir hasta el letrero. Se inclina hasta 12° hacia el lado al que va, con 0,3s de retardo. En los 90ms de subida del destello se encoge hacia su centro con el neón avivado y desaparece; durante la frenada vuelve a entrar desde el borde inferior hasta su sitio. Al entrar, sus ruedas dejan dos surcos de fuego en el suelo, hasta el borde inferior, con los colores del rótulo (`--sun`: amarillo, naranja y rosa, que no cambian con la época). Sus llamas suben, pasan de amarillo a rosa al apagarse y se suman a la luz. Cuando el coche llega a su sitio, el fuego se apaga poco a poco en 1,2s.
- Temblor solo del fondo (`.scene`), al azar y apagándose: 6px durante 800ms en el destello y 3px durante 250ms al acabar un salto corto. El HUD y los textos no se mueven. Con "Sonido" activado el móvil vibra a la vez (`[70, 40, 140]` en el destello, `[40]` en el salto corto).
- Con movimiento reducido el coche se queda aparcado en su sitio, sin traqueteo, estela, vuelo, temblor ni vibración.

Lo demás solo explica estado:

- La palabra aceptada sale del campo hacia el horizonte (sube, encoge y se apaga, 450ms; no con movimiento reducido); la rechazada tiembla 6px.
- Al acabarse el tiempo, el cristal de la tarjeta y el dock se van (150 y 200ms) y el enunciado sube a su sitio sobre el cielo (400ms); entonces empiezan las estrellas. Con movimiento reducido el cambio es directo.
- Al cerrar, las respuestas se encienden como estrellas de la escala, de menos a más rara, en cascada corta y con una pausa antes de la mejor; la Reliquia llega con un destello dorado. Cada estrella lleva solo su texto (sin nivel ni puntos) y se reparte en la franja del cielo, nunca sobre la autopista; junto a un borde, el texto se desplaza hacia dentro (el punto se queda) para no salirse de la pantalla. Después, si se encontró la Reliquia (o cuál era) y "Viajar", a todo el ancho en móvil y al ancho del dock en pantallas grandes. El nivel y los puntos no se escriben en grande: los cuentan las estrellas y el HUD al saltar (quedan para el lector de pantalla).
- Sin respuestas no hay viaje: el botón es "Siguiente pregunta" (o "Ver resultados" en la tercera) y no hay salto ni su sonido.
- Entradas con `--ease-arrive` (`cubic-bezier(0.16, 1, 0.3, 1)`), salidas más cortas que las entradas, sin rebotes.
- Con movimiento reducido: sin estelas, aceleración, vuelos ni temblores; las estrellas aparecen ya encendidas y el año cambia de golpe. Los cambios de color y opacidad que dicen algo se mantienen.

### Llegada

Tras la tercera pregunta, el último salto termina en el año de destino en Numeral `--color-accent-2` con brillo y "Has retrocedido N años". Al empezar la frenada del último salto, la época de destino tiñe el escenario: el cielo, la autopista, el resplandor y el texto pasan a su paleta en 1s (`html[data-era-arriving]` anima las variables de color, registradas con `@property`), así que la llegada ya se ve con sus colores. Tras una pausa de 1,6s pasa a resultados sin desvanecerse: la llegada y la pantalla final comparten maquetación (`ArrivalStage`, una rejilla a todo el alto con el año en la fila central), así que el año se queda donde está y la pantalla final se monta a su alrededor. Con movimiento reducido se salta directamente al resultado, con la época ya puesta.

### Pantalla final

Es otra ruta de escenario: sin letrero, con la cabecera flotando ("Inicio" y audio) y el cielo y la autopista con los colores de la época.

- **Primera pantalla, a todo el alto:** arriba, bajo la cabecera, el nombre de la época en Label, el año y "Has retrocedido N años" (o "Te has quedado en el presente."); en medio, el hecho del año en cristal (`.stage-card`) con su imagen, que es lo único que encoge si falta alto; abajo, el aviso del límite si se alcanza, "Compartir" y la cuenta atrás (el tiempo nunca se parte en dos líneas), y "Tu partida ↓", que baja a la lista, pegado al borde inferior con el mismo estilo que "Cómo se juega" en la portada. Sin hecho para el año, el año se queda en el centro y lo demás va debajo.
- **Carga progresiva tras la llegada:** el año aparece en el mismo sitio que en la llegada, en el centro, y el nombre de la época entra con un fundido de 400ms. Con los datos, a los 300ms el año sube a su sitio (600ms, `--ease-arrive`) y al terminar entran el hecho, lo de abajo y la lista con un fundido de 400ms. Al abrir la pantalla directamente o recargar, un skeleton con la forma de la pantalla ya montada y después todo a la vez, sin fundidos ni subida. Con movimiento reducido, el año cambia de sitio de golpe.
- **Al hacer scroll,** en la columna de 42rem y en cristal (`.stage-card`, como el enunciado de /jugar): la lista "Tu partida". La lista lleva en la cabecera el total alineado a la derecha en `--color-accent-2`; por pregunta, una fila con el enunciado y "+N"; por respuesta, el punto de color de su rareza (`--color-tier-*`, el mismo de las estrellas del revelado, que no cambia con la época), el texto, el nivel y los puntos en Faded Lavender y el % alineado a la derecha. Cierra una línea corta sobre el % y, mientras el día siga abierto, "provisionales". Los emojis de rareza solo quedan en el texto para compartir.
- **Al final,** el pie de página.

### Account Code

El código de cuenta recién creado en "Tu cuenta". No es un panel: es un bloque dentro del panel, como los avisos.

- **Bloque:** fondo Midnight Violet al 70%, igual que los campos, con borde de 1px en Arcade Yellow al 60% y esquinas de 4px.
- **Contenido:**
  - la etiqueta "Tu código de cuenta" en Kanit seminegrita en mayúsculas;
  - el código en VT323 de 2.25rem en Arcade Yellow, con espaciado ancho y sin brillo;
  - el botón secundario "Copiar";
  - el aviso magenta de que no se puede recuperar.
- Arcade Yellow porque el código es una recompensa que el jugador se lleva. No brilla porque no es lo que hay que mirar mientras se juega (The Glow Is Hierarchy Rule).

### Ranking

La clasificación de `/ranking` va en un solo panel, bajo el panel del título.

- **Selector de periodo:** una pastilla de cristal como la del interruptor de sonido (borde Line al 80%, fondo al 60%) con cuatro botones iguales: "Hoy", "Semana", "Mes" e "Histórico". Van en Kanit 800 cursiva mayúscula de 0.75rem (0.875rem desde 640px) y miden 40px de alto. Es un grupo con nombre accesible "Periodo" y cada botón lleva `aria-pressed`.
  - **Seleccionado:** magenta al 15% con el resplandor interior magenta del botón secundario, en tinta.
  - **El resto:** en Faded Lavender, y en tinta al pasar el puntero.
- **Filas:** una lista ordenada con tres columnas.
  - **Posición:** Kanit 900 cursiva en Arcade Yellow, con cifras tabulares. Los empates repiten el número.
  - **Nombre:** VT323 de 1.25rem; si no cabe, se corta con puntos suspensivos.
  - **Puntos:** Kanit 800 cursiva, con "pts" en Faded Lavender.
  - Las filas se separan con una línea discontinua en Grid Purple, como la lista de rarezas de Estadísticas.
- **Fila propia:** borde magenta de 1px, fondo magenta al 10% y el resplandor interior del botón secundario, con "(tú)" en Faded Lavender tras el nombre y `aria-current`. No brilla hacia fuera: destaca sin competir con la acción principal (The Glow Is Hierarchy Rule).
  - Si queda fuera de las 100 primeras, va al final, después de "···".
- **Debajo de la lista**, en Faded Lavender, el número de jugadores clasificados.
- **Sin nombre en el ranking,** un segundo panel con la invitación "Ponte un nombre para aparecer en el ranking." y el botón primario "Elegir nombre".
- La clasificación es un componente compartido (`Leaderboard`): el ranking de cada grupo usa las mismas pestañas, filas y estados.

### Grupos

`/grupos`, `/grupos/unirse/<código>` y `/grupos/<id>` usan los paneles, campos y botones de siempre, con un título de sección en Kanit 800 cursiva mayúscula por panel.

- **Lista de grupos:** cada grupo es un enlace a toda la anchura con borde Grid Purple de 1px. Lleva el nombre en Kanit 800 cursiva mayúscula y, debajo en Faded Lavender, los miembros, el nombre del jugador en el grupo y "Administras" si es el caso. Al pasar el puntero, el borde pasa a magenta y el fondo a magenta al 10%.
- **Código del grupo:** las 6 letras con guion (`ABC-DEF`) en Kanit 900 de 1.5rem, en Arcade Yellow y con tracking ancho, para dictarlo sin confusiones. Debajo, el botón primario "Invitar", que comparte o copia el enlace y confirma con "Enlace copiado" como "Compartir".
- **Campo del código:** se escribe con formato `ABC-DEF` mientras se teclea (mayúsculas y guion tras la tercera letra).
- **Filas expandibles:** en "Hoy" de un grupo, la fila de otro miembro es un botón con `aria-expanded` y `aria-controls`, con un triángulo (▾/▴) en Faded Lavender tras el nombre. Al pasar el puntero, fondo magenta al 10%. Debajo se abren sus respuestas, por pregunta: el enunciado en Kanit cursiva, los puntos y cada respuesta con su rareza y sus puntos en Faded Lavender. Si no se pueden ver, una línea en Faded Lavender lo explica. La fila propia y las de los otros periodos no se despliegan.
- **Miembros:** una lista con separadores discontinuos en Grid Purple, como las filas del ranking. Lleva el nombre en VT323 de 1.25rem, "(tú)" en Faded Lavender y "Administra" en Arcade Yellow. Para el administrador, "Expulsar" es un botón secundario a la derecha.
- **Confirmaciones** ("Expulsar", "Salir del grupo"): el mismo bloque en dos pasos que "Borrar mis datos". Es un `alertdialog` con borde Danger, el botón de peligro "Sí, …" y "Cancelar".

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
