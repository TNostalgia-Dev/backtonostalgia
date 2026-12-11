# Proposal

## Why

El viaje en el tiempo ya se nota en el escenario (estelas, autopista que acelera, destello), pero no hay nada que viaje: el jugador ve el mundo moverse sin un protagonista. En One in a Moon, en el que se inspira el juego, el cohete hace de protagonista: casi no se mueve en la pantalla, el mundo pasa a su alrededor y su reacción crece con la puntuación. Queremos esa misma dinámica con un DeLorean pequeño que circula por la autopista de neón y que, en el salto, acelera o despega según los años que se retroceden.

## What Changes

- Un coche pequeño, visto desde detrás (una ilustración que aporta el proyecto, con halo y estela de los colores de la época), circula siempre por la autopista de neón, en todas las pantallas, por detrás del contenido, estable y con un traqueteo de vez en cuando.
- En un salto corto (sin destello), el coche acelera por la carretera con una estela de neón, sin despegar, y al volver a crucero el fondo tiembla un poco.
- En un salto largo (el que apaga la autopista y acaba en destello), el coche despega y se coloca más o menos en el centro de la pantalla, serpenteando al azar a velocidad constante, cada vez más pequeño como si se alejara, e inclinándose hacia el lado al que va. En el destello desaparece, el fondo tiembla con fuerza y, durante la frenada, el coche vuelve a entrar por el borde inferior hasta su sitio en la carretera.
- El temblor mueve solo el fondo (cielo, estrellas, autopista y coche): el HUD, los textos y los botones se quedan quietos.
- Con el temblor, el móvil vibra, solo si "Sonido" está activado y el dispositivo lo admite.
- Con `prefers-reduced-motion: reduce`, el coche se queda aparcado en la carretera: sin traqueteo, sin estela, sin vuelo, sin temblor ni vibración.
- Sin dependencias nuevas: se dibuja en un canvas y se anima con `motion`, que ya está instalado.

## Capabilities

### New Capabilities
- `scene-car`: el coche del escenario, cómo circula en crucero, cómo reacciona en cada salto según los años (acelerón o vuelo al azar, desaparición en el destello y vuelta por la carretera), el temblor del fondo y la vibración que acompañan al salto, y su comportamiento con movimiento reducido.

### Modified Capabilities
(ninguna: el salto de `game-stage` no cambia de duración, de orden ni de condiciones; el coche y el temblor se añaden encima y la regla de movimiento reducido de `game-stage` ya prohíbe los temblores)

## Impact

- `src/layout/scene.ts`: `runWarp` anima también el estado del coche (despegue, desaparición en el destello y entrada por abajo) y el temblor del fondo, y avisa del momento del impacto para la vibración.
- Nuevo `src/layout/DeLorean.tsx` (canvas del coche) y lógica pura de su pose, con tests.
- `src/layout/Layout.tsx` e `src/index.css`: una capa de fondo que agrupa estrellas, autopista y coche para que tiemblen juntos sin mover el contenido.
- `src/pages/PlayPage.tsx`: vibración en el impacto, condicionada al interruptor "Sonido".
- Sin cambios en la API, la base de datos ni las dependencias.
