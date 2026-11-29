# Proposal

## Why

El letrero de la cabecera imita un neón, pero es completamente estático: no tiene el carácter imperfecto de un tubo real que chisporrotea. Hacer que algunas letras parpadeen al azar y que, de vez en cuando, una se funda y el jugador pueda "arreglarla" a clics, da vida a la cabecera y añade un pequeño secreto para quien se queda mirando. Para que esos clics no choquen con la navegación, el letrero deja de ser un enlace y la vuelta al inicio pasa a un botón propio.

## What Changes

- **Parpadeo aleatorio**: cada pocos segundos (a intervalos al azar) una pieza del letrero, ya sea una letra de "BACK" o "NOSTALGIA", la flecha o "TO", hace una ráfaga breve de parpadeo, como un tubo que pierde contacto, y vuelve a encenderse.
- **Letra fundida**: muy de vez en cuando, y nunca en los primeros 30 s, una ráfaga termina con la letra apagada: se ve el tubo sin luz. Solo puede haber una letra fundida a la vez, y la flecha y "TO" nunca se funden. Al hacer clic en ella intenta encenderse con un chispazo. Los dos primeros clics fallan, el segundo con un chispazo más largo, y al tercero, en total, sin plazo entre clics, se queda encendida.
- **Sonido del secreto**: cada intento suena con un zumbido eléctrico cada vez más largo, y el encendido con un sonido propio, siempre que los efectos estén activados. Los parpadeos al azar no suenan.
- **Reposo**: con `prefers-reduced-motion: reduce` el letrero no parpadea ni se funde. En las épocas claras no parpadea; si ya había una letra fundida, sigue fundida y se puede arreglar igual.
- **BREAKING (UX)**: el letrero deja de ser un enlace a la portada y deja de iluminarse al pasar el puntero o darle el foco. Sigue anunciándose una vez como "Back to Nostalgia".
- **Botón para volver al inicio**: en la fila superior de la cabecera, a la izquierda de los controles de audio, aparece un botón "Inicio" (nombre accesible "Volver al inicio") en todas las pantallas excepto la portada y `/jugar`. Los dos estados de error de `/jugar` añaden un botón "Volver al inicio" junto a "Reintentar".

## Capabilities

### New Capabilities

- `home-navigation`: cómo vuelve el jugador a la portada desde las demás pantallas: el botón de la cabecera, en qué rutas aparece y la salida en los errores del reto.

### Modified Capabilities

- `brand-header`: el letrero deja de ser enlace y de responder al foco y al puntero; se añaden el parpadeo aleatorio, la letra fundida que se arregla con tres clics y su reposo con movimiento reducido y en épocas claras.
- `game-audio`: los efectos de sonido incluyen los intentos de encendido de la letra fundida y su encendido final.

## Impact

- `src/components/NeonSign.tsx`: letras en piezas separadas, estado de la letra fundida y manejo de clics.
- Lógica nueva para programar los parpadeos al azar (hook o módulo puro en `src/components/`), con azar y tiempos inyectables para los tests.
- `src/index.css`: animación de ráfaga, estado apagado, cursor y `touch-action` de la letra fundida; se eliminan los estilos de hover y foco de `.neon-link`.
- `src/layout/Layout.tsx`: se quita el `<Link>` del letrero y se añade el botón "Inicio" según la ruta.
- `src/pages/PlayPage.tsx`: "Volver al inicio" en los errores de autenticación y de partida.
- `src/audio/effects.ts`: tres efectos nuevos.
- Tests: `src/App.test.tsx` (los tests del logo pasan a comprobar el letrero sin enlace y el botón nuevo) y tests nuevos del parpadeo y la letra fundida.
- `DESIGN.md`: la descripción del rótulo menciona el parpadeo y la letra fundida.
- Sin cambios en el servidor, las RPC ni las dependencias.
