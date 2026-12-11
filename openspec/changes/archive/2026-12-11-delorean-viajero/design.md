# Design

## Context

- El fondo lo pintan `Starfield` (canvas a pantalla completa, `z-index: -2`) y `NeonRoad` (canvas del 36vh inferior, `z-index: -1`, al 50 % de opacidad y con máscara de fundido) desde `src/layout/Layout.tsx`, en todas las pantallas. Los dos leen en cada fotograma `warp` (`src/layout/scene.ts`, un `MotionValue` de 0 en crucero a 1 a toda velocidad) y pausan su bucle con la pestaña oculta. Con movimiento reducido pintan un solo fotograma y repintan al cambiar el tamaño o `data-era`.
- `runWarp(years, onBrake)` en `scene.ts` controla todo el salto: aceleración de 1,6 s, tramo a toda velocidad, destello solo si `flashStrength(years) > 0` y frenada de 1 s. Termina con temporizadores para que los tests manden el reloj. Lo llama `PlayPage.jump` tras la retirada de las estrellas; con movimiento reducido no hace nada.
- Con los valores actuales, la autopista empieza a apagarse con 10 años y el destello existe desde 12 años (`flashStrength(11) ≈ 0,04 < 0,05`). Con 25 años o más, la autopista desaparece del todo.
- En la fase de revelado, al pulsar "Viajar" el botón y el titular se ocultan (`leaving`), así que el centro de la pantalla queda libre durante el salto.
- El ajuste "Sonido" está en `useAudio().settings.effects`, solo dentro de React.
- Referencia de la dinámica (One in a Moon): el cohete casi no se mueve en pantalla y es el mundo el que pasa. La reacción crece con la puntuación: potencia de la llama, estelas, duración, curva y temblor de 3 a 7 px que se apaga. Ver proposal.md para la motivación y `specs/scene-car` para los requisitos.

## Goals / Non-Goals

**Goals:**
- Que el coche lea el mismo estado del salto que el resto del fondo, sin rerenderizar React en cada fotograma.
- Toda la coreografía del salto en un solo sitio (`runWarp`), con tiempos verificables con temporizadores falsos.
- La pose del coche, su vuelo y el temblor en funciones puras con test.

**Non-Goals:**
- Que la forma de volar dependa del nivel de la mejor respuesta: por ahora solo cuentan los años.
- Cambiar duraciones, curvas o umbrales del salto existente.
- Sonidos nuevos: el efecto `travel` sigue igual.
- Interacción con el coche (clics, controlarlo).

## Decisions

### 1. Un canvas propio para el coche
`src/layout/DeLorean.tsx` pinta en un `<canvas>` a pantalla completa (`pointer-events: none`, `aria-hidden`) con el mismo esqueleto que `NeonRoad`: ajuste a `devicePixelRatio`, bucle `requestAnimationFrame` pausado con la pestaña oculta y, con movimiento reducido, un solo fotograma que se repinta al cambiar el tamaño o `data-era`.

*Alternativas:*
- **Dibujarlo dentro de `NeonRoad`.** Ese canvas solo cubre el 36vh inferior, está al 50 % y con máscara, y se apaga en el túnel: el coche saldría medio transparente y se cortaría al volar.
- **Un SVG en el DOM movido con `transform`.** Resuelve el coche, pero la estela de partículas necesitaría otro canvas igualmente.

### 2. El estado del coche lo anima `runWarp`
Al empezar el salto, el coche tiene que saber si va a volar, y con `warp` no basta: a mitad de la aceleración, un salto de 12 años y uno de 40 tienen el mismo valor. Se añaden a `scene.ts` estos `MotionValue` globales, como `warp` y `flash`:

- `carLift`: 0 en la carretera, 1 volando en el centro de la pantalla.
- `carEntry`: 1 en su sitio, 0 fuera de la pantalla por abajo.
- `carVanish`: de 0 a 1 mientras el coche se encoge hacia su centro con el neón avivado.
- `shake`: fuerza del temblor del fondo, que decae hasta 0.

En un salto largo (`flashStrength(years) > 0`), `runWarp`:
1. anima `carLift` de 0 a 1 durante la aceleración;
2. en el destello, anima `carVanish` de 0 a 1 durante los `FLASH_IN_MS` de subida y después pone `carLift`, `carEntry` y `carVanish` a 0 con `jump` (el coche desaparece);
3. lanza el temblor fuerte;
4. anima `carEntry` de 0 a 1 con salida suave durante los `BRAKE_MS` de la frenada.

Como `runWarp` solo se resuelve tras la frenada, el coche está en su sitio antes de la lectura siguiente. En un salto corto no toca `carLift` y lanza el temblor suave al acabar la frenada, sin esperar a que termine.

*Alternativa:* deducir el vuelo en el componente a partir de `warp` y de un valor máximo publicado aparte. Repartiría la coreografía entre dos sitios y no se podría probar con el reloj falso de los tests de `scene.ts`.

### 3. "Salto largo" = salto con destello
El usuario pidió que el coche vuele cuando la animación oculta la autopista y que desaparezca en el destello. Se usa exactamente la condición del destello, `flashStrength(years) > 0` (12 años o más con los valores actuales), para que nunca desaparezca sin destello. Si cambian los umbrales del túnel, el coche los sigue solo.

### 4. Pose del coche en una función pura
`carPose(input)` (en `src/layout/car.ts`) recibe el tamaño de la ventana, `warp`, `carLift`, `carEntry`, el estado del vuelo y el tiempo. Devuelve x, y, escala, inclinación y visibilidad. Valores de partida, que se ajustarán al verlo:

- **Sitio de crucero:** centrado en horizontal; en vertical, al 45 % de la autopista desde el horizonte (y ≈ 0,80 del alto). Ancho `clamp(44 px, 7vw, 84 px)`.
- **Vuelo:** interpolación con `smoothstep(carLift)` desde el sitio de crucero hasta y ≈ 0,45 del alto, con escala 1,3, como si se acercara a la cámara. Desde que despega se va alejando: la escala de vuelo baja sin parar hacia el 45 % (1,3 × (0,45 + 0,55 · e^(−t/1,5 s))). A 1280 px de ancho, el coche pasa de unos 68 px a unos 52 px en un salto de 25 años.
- **Movimiento en vuelo:** `stepWander` mueve el coche al azar alrededor del centro del vuelo **a velocidad constante** (0,24 anchos/s) y sin tramos rectos: siempre está girando algo. El giro que pide es un serpenteo de dos ondas lentas (2 a 4,5 rad/s de frecuencia, con fases al azar en cada vuelo) de hasta 3 rad/s. Cuando se sale de la zona (una elipse de ±18 % del ancho y ±15 % del alto), pesa cada vez más volver al centro: desde la mitad de la zona empieza a mezclarse, y desde 1,2 veces manda del todo, con 6 rad/s por radián que le falte y hasta 5 rad/s. El giro real tiene inercia: se acerca al que pide en unos 0,18 s, así que las curvas entran y salen sin tirones. El vuelo es un plano visto en perspectiva: en pantalla, el desplazamiento vertical se multiplica por 0,45, como si fuera hacia el fondo o hacia la cámara. Así las curvas pueden ser amplias (unos 100 px de radio) sin que el coche suba hasta el letrero. El desplazamiento se multiplica por `smoothstep(carLift)`. En la carretera vuelve al centro con un rumbo nuevo al azar, casi horizontal, y ondas nuevas. *Alternativas que se probaron:* un vaivén senoidal ligado a `warp` (arrancaba lento y cada salto llevaba un ritmo distinto) y después a ritmo fijo de 1 ciclo/s (uniforme, pero el usuario quería un movimiento al azar, no un vaivén). Después, ir hacia destinos al azar: primero con un giro sin inercia de hasta 4 rad/s (rígido) y luego con inercia. Seguía teniendo tramos rectos entre destino y destino y el usuario lo veía poco fluido. Sin la perspectiva, a 0,24 anchos/s y con una zona de ±6 % del alto, el coche pasaba casi todo el tiempo girando a 5 rad/s para volver al centro y se veía enredado.
- **Inclinación:** sigue a cos(rumbo) con un retardo de unos 0,3 s, hasta unos 12°: el coche se inclina hacia el lado al que va, va recto cuando sube o baja y no cambia de inclinación de golpe.
- **Traqueteo en crucero:** el coche va quieto y, de vez en cuando, vibra como al pasar un bache. `cruiseJolt(time)` parte el tiempo en tramos de 2,5 s; en un 60 % de ellos, en un momento al azar, vibra 220 ms a 25 Hz, empezando en 1,5 px y apagándose. El azar sale de un hash del número de tramo, así que la función es pura. Se atenúa mientras vuela. *Alternativa descartada:* un bote continuo de 1,5 px a 1,5 Hz, que parecía que el coche flotaba.
- **Salto corto:** un temblor de 1 px proporcional a `warp` en el propio coche; sin altura.
- **Entrada:** y interpolada desde el alto de la ventana más el alto del coche hasta el sitio de crucero, según `carEntry`.

*Alternativa:* animar cada propiedad con su propio `MotionValue`. Serían más valores globales y no se podría probar la pose sin montar nada.

### 5. Estela de partículas en el mismo canvas
Partículas que salen de los dos escapes: los bloques rectangulares de encima de los pilotos. Cuántas salen depende de `warp`; viven entre 400 y 700 ms, se desplazan hacia abajo y hacia atrás (el mundo pasa) y se desvanecen. Hay un máximo de 200. Usan el color `--road-2` de la época, así que en el último salto cambian solas con la época de destino. No hay estela en crucero ni con movimiento reducido. Las partículas solo salen en la carretera: `trailWarp` las corta al despegar, y a mitad del despegue ya no sale ninguna.

**En vuelo, estela de luz y escapes encendidos.** Volando, las partículas que caen en vertical parecían polvo, así que el usuario las descartó. Su lugar lo toman:
- una estela de luz por escape (`stepRibbon`): el recorrido reciente del escape, dibujada por encima del coche, cada punto vive 380 ms y deriva 0,12 px/ms hacia abajo, hacia la cámara. Se dibuja como un halo rosa ancho y un núcleo amarillo fino que se estrechan y se apagan con la edad, sumando luz;
- cada escape se ilumina entero, con un borde naranja y el centro amarillo, parpadeando y sumando luz para que su rejilla se siga viendo.

Los dos crecen con el despegue y se apagan al desaparecer en el destello.

**Fuego en el suelo (solo tras el destello).** Inspirado en las marcas de fuego que deja el coche de la película al volver. Un calor (`stepHeat`) vale 1 mientras `carEntry` < 1 y, cuando el coche llega a su sitio, baja de forma lineal hasta 0 en 1,2 s. `fireTracks` da un surco por rueda, de la rueda al borde inferior por la recta del punto de fuga, y `stepFlames` hace nacer llamas en puntos al azar de los surcos (0,3 por ms y surco con calor 1, máximo 160). Las llamas suben un poco y viven entre 300 y 700 ms. Se dibujan detrás del coche, sumando luz (`lighter`), con los colores del degradado del rótulo (`--sun`: #ffe14a, #ff8a1f, #ff2fb9). Son fijos como el rótulo y no cambian con la época. El surco es una línea de 2 a 4 px con degradado de amarillo a rosa y halo naranja. Las llamas pasan de amarillo a naranja y a rosa al apagarse y son más grandes cuanto más abajo, por la perspectiva. En el salto corto `carEntry` no baja, así que no hay fuego.

**Estelas de las ruedas (solo salto corto).** `wheelStreaks` devuelve una línea por rueda desde su punto de apoyo en la imagen, (10, 67,5) y (89, 67,5) de `CAR_BOX`, hacia el borde inferior. Siguen la recta que viene del punto de fuga de la autopista, en el horizonte, así que se abren como sus líneas. Su intensidad es `warp · (1 − smoothstep(carLift))²`: el largo es esa fracción de la distancia al borde inferior y la opacidad crece con ella. Se apagan en cuanto el coche empieza a despegar y no salen mientras entra por abajo (`carEntry` < 1), así que en un salto largo no se ven. Van a 1,5 px, con degradado hasta transparente, en `--color-accent-2` para no confundirse con las líneas de la autopista, que salen de `accent`.

### 6. Dibujo del coche
Es una ilustración del DeLorean visto desde detrás que aporta el proyecto. El original está en `docs/delorean-original.png` (1619 × 972 px, 1,4 MB). La app sirve `public/delorean.webp`: el original recortado a su contorno (1265 × 861) y reducido a 320 px de ancho, unos 26 KB, generado con `sharp`, que ya es dependencia de desarrollo. Con 320 px basta para el tamaño más grande que se dibuja (84 px × 1,3 en vuelo, con densidad de píxeles 2). `CAR_BOX` (100 × 68) guarda su proporción. El PWA precachea también `.webp` para que el coche se vea sin conexión.

Se dibuja con `drawImage` sobre la pose y, hasta que carga, no se dibuja nada. El halo es un `shadowBlur` en `--color-accent`, que crece con `glow`. Los escapes son los dos bloques rectangulares de encima de los pilotos: (21,5, 8,5) y (64, 8,5) de `CAR_BOX`, de 15 × 18, medidos en la imagen. Las estelas salen de su centro. Las partículas de la carretera se dibujan detrás del coche, así que asoman por debajo; la estela de luz del vuelo va por encima. La ilustración no cambia de color con la época; el halo y la estela sí.

*Alternativa descartada:* la primera versión era una silueta propia en contorno de neón (`Path2D`) con los colores del tema. Se sustituyó por la ilustración a petición del usuario.

### 7. Capa de fondo que tiembla sin mover el contenido
`Layout` envuelve `Starfield`, `NeonRoad` y `DeLorean` en un `motion.div.scene` (fijo, `inset: 0`, `z-index: -1`, `pointer-events: none`). El temblor se aplica en sus `x` e `y`, unos `MotionValue` derivados de `shake`. En cada actualización toman un desplazamiento al azar de ±`shake · amplitud`: 6 px en el destello (unos 800 ms), 3 px en el salto corto (unos 250 ms).

Como el contenedor ya es fijo y ocupa toda la ventana, que el `transform` lo convierta en el bloque contenedor de sus hijos fijos no cambia su geometría. Dentro, las capas conservan su orden. El degradado de `body::before` y el destello (`.warp-flash`, `z-index: 40`) quedan fuera y no tiemblan.

*Alternativa:* desplazar cada canvas por separado. Serían tres sitios que tocar y podrían desincronizarse.

### 8. Vibración desde `PlayPage`
`runWarp(years, { onBrake, onImpact })`: la firma pasa de un callback suelto a un objeto de opciones. `onImpact('flash' | 'settle')` avisa en el destello y al acabar un salto corto. `PlayPage` vibra solo si `settings.effects` está activado y `navigator.vibrate` existe, dentro de un `try`: `[70, 40, 140]` en el destello y `[40]` al acabar un salto corto. "Viajar" es un clic, así que el navegador ya tiene la activación del usuario. Con movimiento reducido `runWarp` sale al principio, así que no hay impacto ni vibración.

*Alternativa:* vibrar dentro de `scene.ts`. Ahí no se puede leer el ajuste "Sonido", que vive en el contexto de React.

## Risks / Trade-offs

- [El destello de los saltos de 12 a 14 años es débil (fuerza 0,11–0,32) y la desaparición podría verse como un corte seco] → En los `FLASH_IN_MS` el coche se encoge rápido hacia su centro mientras su neón se aviva (`carVanish`, decisión 2), en vez de borrarse de golpe. Se revisa con capturas seguidas de un salto de 12 años.
- [En el móvil, durante la pregunta, el dock puede tapar parte del coche] → El coche es decorativo y va a media autopista. Durante el salto el dock y el botón no están.
- [El contenedor `.scene` cambia el contexto de apilamiento y podría tapar o dejar asomar capas] → Comprobación en el navegador de la portada, `/jugar` y `/resultados`: las estrellas, la autopista y el coche quedan por detrás del contenido, y los enlaces siguen recibiendo clics.
- [Rendimiento: un tercer canvas a pantalla completa] → Solo se dibujan el coche y las partículas (tope de 200), sin repintar un fondo. El bucle se pausa con la pestaña oculta.
- [jsdom no tiene canvas] → `getContext` devuelve `null` en los tests y el componente no hace nada. La lógica vive en funciones puras y en `runWarp`, que sí se prueban.
- [`navigator.vibrate` no existe en iOS y algunos navegadores lo ignoran] → Se comprueba que existe y se llama dentro de un `try`. Sin vibración, todo lo demás sigue igual.
- [Parecerse demasiado al coche de la película] → La ilustración la aporta el proyecto. El fuego del suelo es un guiño pedido por el usuario, dibujado con partículas propias y los colores del rótulo.

## Migration Plan

Solo cliente: se despliega con la app y se revierte quitando el componente y la envoltura `.scene`. No hay datos ni ajustes que migrar.
