# Tasks

## 1. Preparación y dirección visual

- [x] 1.1 Añadir la dependencia `motion` con `pnpm add motion` y verificar que `pnpm build` termina sin errores
- [x] 1.2 Crear `src/layout/scene.ts` con el `MotionValue` `warp` (design.md, decisión 2), reiniciarlo a 0 en el setup de Vitest y envolver `Layout` en `<MotionConfig reducedMotion="user">`; verificar con `pnpm test` que los tests existentes siguen pasando
- [x] 1.3 Añadir `interactive-widget=resizes-content` al `<meta name="viewport">` de `index.html` y crear el hook que fija `--app-h` con `visualViewport.height` (por defecto `100dvh`), con un test que simula un cambio de `visualViewport` y comprueba la variable
- [x] 1.4 Cargar las skills `impeccable` y `taste-skill:design-taste-frontend` y fijar con ellas en `src/index.css` los tokens del escenario: colores y tamaños `--tier-*` de las estrellas, rojo de últimos segundos, superficies del HUD y del dock. Verificar que `pnpm lint` y `pnpm build` pasan y dejar en el informe de la tarea la paleta elegida

## 2. Fondo vivo: estrellas en canvas y autopista con velocidad

- [x] 2.1 Reescribir `src/layout/Starfield.tsx` en `<canvas>`: titileo por estrella, estrellas fugaces, estelas radiales proporcionales a `warp`, número de estrellas limitado por superficie (≤ 120), pausa con `document.hidden` y un solo fotograma con movimiento reducido. Mover el cálculo de posición y longitud de estela a una función pura con test (con `warp` 0 la longitud es 0 y crece con `warp`). Retirar las reglas `.star` y `.shooting-star` de `index.css`
- [x] 2.2 Hacer que `NeonRoad` multiplique su velocidad por `1 + warp * k` y verificar con un test de la función de fase que con `warp = 1` la cuadrícula avanza más rápido que con `warp = 0`
- [x] 2.3 Verificación en navegador (verificar-en-navegador): abrir `/` → hay un `<canvas>` de estrellas en el fondo y dos capturas separadas 1 s muestran el titileo; con `prefers-reduced-motion: reduce` las dos capturas son idénticas

## 3. Cabecera según la ruta

- [x] 3.1 En `Layout`, ocultar el letrero y el pie de página en `/jugar` (`isPlayRoute`, con salida de Motion) manteniendo el interruptor "Sonido". Actualizar los tests de `Layout`/`App`: en `/jugar` no está "Back to Nostalgia" ni el enlace "Privacidad" y sí el botón "Sonido"; en `/` siguen los dos
- [x] 3.2 Verificación en navegador: en `/` se ven el letrero y el pie; pulsar "Jugar" → en `/jugar` no se ven el letrero ni los enlaces "Estadísticas", "Tu cuenta" y "Privacidad", y sí el botón "Sonido"

## 4. Máquina de la partida: historial y año del HUD

- [x] 4.1 Llevar el historial `closed: { position, points, bestTier }[]` en `useGameMachine` (fuera de las vistas, porque `starting` lo perdería), construido con `closedFromToday` al cargar y ampliado con `closedQuestion` en cada cierre (funciones puras de `src/game/machine.ts`), con tests en `machine.test.ts` para el inicio, después de `finished` y al reanudar desde `get_today` con preguntas cerradas
- [x] 4.2 Crear la función pura `hudProgress(challengeYear, closed, revealing)` (año y puntos; no resta la pregunta que se está revelando; límite `MIN_YEAR`) con tests: 2026 sin cerradas → 2026; `question` tras 14 → 2012; `reveal` de la 2 con 14 y 9 → 2012; suma de 200 → 1850
- [x] 4.3 Quitar "Terminar" de la interfaz de `GameActions` (el comentario y el uso; `finish` queda para el fin del tiempo y la respuesta `closed`) y verificar con `useGameMachine.test.ts` que el fin del tiempo sigue cerrando la pregunta una sola vez

## 5. Pantalla de pregunta: HUD, lectura y dock

- [x] 5.1 Crear el HUD (año con `hudYear`, tres marcas con el color del mejor nivel o apagadas, puntos acumulados) y su test: con una pregunta cerrada de 14 puntos en un reto de 2026 muestra 2012, 14 y la primera marca coloreada
- [x] 5.2 Sustituir el panel de la pregunta por la tarjeta del enunciado (encabezado de nivel 2) con el aviso "El reloj empieza en N" durante la lectura y el campo "Tu respuesta" deshabilitado; test con reloj falso: a los 0 s se ve "El reloj empieza en 3" y a los 3 s el campo está habilitado
- [x] 5.3 Crear el dock de una fila (anillo SVG con los segundos, campo, botón de enviar, barra de tiempo y contador de respuestas aceptadas) y el estado de últimos 10 s en rojo con el tinte de los bordes; retirar `Countdown.tsx`. Tests: con 11 s no hay estado de alerta y con 10 s sí; el contador muestra `accepted.length`
- [x] 5.4 En `AnswerInput`, quitar la lista "Respuestas aceptadas", mostrar "¡Dentro!" sin la etiqueta, añadir el vuelo de la palabra aceptada hacia el horizonte y el temblor de la rechazada, manteniendo sugerencia, foco, "Ya la tienes" y "No está en la lista". Actualizar `AnswerInput.test.tsx` (ya no existe la lista; el contador sube; los escenarios de foco y sugerencia siguen pasando)
- [x] 5.5 Quitar el botón "Terminar" de `PlayPage` y actualizar `PlayPage.test.tsx` y `PlayPage.audio.test.tsx`: no hay botón "Terminar"; al llegar el tiempo a 0 se llama una vez al cierre y suena `close`
- [x] 5.6 Verificación en navegador a 1280 × 800: pulsar "Jugar" en `/` → se ve el enunciado y "El reloj empieza en 3"; a los 3 s el campo "Tu respuesta" tiene el foco y el anillo muestra 60; enviar una respuesta válida → aparece "¡Dentro!", el contador pasa a 1 y no hay ninguna lista; a falta de 10 s el anillo y la barra están en rojo (capturas de cada momento)
- [x] 5.7 Verificación en navegador a 360 × 640: con el campo "Tu respuesta" enfocado, el enunciado y el dock se ven a la vez sin solaparse (captura)

## 6. Revelado como estrellas

- [x] 6.1 Crear `revealSchedule(answers)` (design.md, decisión 5) con tests: orden por puntos ascendentes con desempate por orden de envío, pausa antes de la mejor y duración total < 6 s con 1, 15 y 50 respuestas
- [x] 6.2 Crear `starLayout(n, seed, maxCols)` con tests: misma semilla → mismas posiciones; todas dentro de la capa del cielo, que acaba encima del titular; una estrella por celda con 1, 15 y 50 respuestas; máximo de columnas en el móvil
- [x] 6.3 Crear el componente de revelado de estrellas que sustituye a `QuestionReveal`: estrellas con texto, nivel y puntos, tamaño y color por nivel, titular con el mejor nivel y "+N puntos · N años atrás", "¡Encontraste la Reliquia!" / "La Reliquia era X", estado sin respuestas, lista `sr-only`, completar al momento con clic, Enter o Espacio, sonido del mejor nivel al encenderse y aparición inmediata con movimiento reducido. Tests: los textos de la Reliquia, la lista accesible con nivel y puntos, el estado sin respuestas con "Viajar" y que Enter muestra el titular antes de que acabe la secuencia. Retirar `QuestionReveal.tsx` y su test
- [x] 6.4 Verificación en navegador: jugar la pregunta 1 con dos respuestas válidas y esperar al fin del tiempo → las estrellas se encienden de menos a más rara, aparecen el titular y el botón "Viajar", y se ve "La Reliquia era" o "¡Encontraste la Reliquia!" (serie de capturas cada ~0,5 s comparadas con la caída y el revelado de krillion.io); recargar la página → el revelado de la pregunta 1 se ve con las estrellas encendidas

## 7. Salto entre preguntas y llegada final

- [x] 7.1 En `PlayPage`, al pulsar "Viajar" tras la pregunta 1 o 2: animar `warp`, estirar y desvanecer las estrellas del revelado y rodar el año del HUD hasta `hudYear` (≤ 2,5 s), y solo al terminar llamar a `actions.start(next)`, manteniendo el escenario (sin skeleton) durante `starting`. Con movimiento reducido el año cambia sin animación. Tests con reloj falso: `start` no se llama antes de terminar el salto; con movimiento reducido se llama de inmediato
- [x] 7.2 Sustituir `TravelAnimation` por la llegada: tras la pregunta 3, "Viajar" hace el salto hasta el año de destino, muestra el año y "Has retrocedido N años" y navega a `/resultados` con la fecha del reto; con movimiento reducido navega sin animación. Retirar `TravelAnimation.tsx`, su test y lo que deje de usarse en `travel.ts`. Tests: navega a `/resultados` con `state.date` y se ve "Has retrocedido 45 años" en el caso de la spec
- [x] 7.3 Verificación en navegador: en el revelado de la pregunta 1 pulsar "Viajar" → capturas cada ~0,3 s muestran estelas y la autopista acelerando mientras baja el año del HUD; después se ve el enunciado de la pregunta 2 con "El reloj empieza en 3"; recargar durante la pregunta 2 → el HUD conserva el año y la primera marca coloreada

## 8. Portada a pantalla completa

- [x] 8.1 Medir la cabecera en `Layout` (`--header-h` con `ResizeObserver`) y rehacer el hero de `HomePage`: lema "3 preguntas · 1 minuto · cuanto más rara, más atrás viajas", acción principal (o skeleton, error o aviso sin reto), cuenta atrás bajo "Ver tus resultados" con el reto completado y pista de scroll, con alto `calc(100svh - var(--header-h))`. Actualizar `HomePage.test.tsx` (lema, acción por estado, cuenta atrás solo con el reto completado)
- [x] 8.2 Añadir bajo el hero las secciones "Cómo se juega" (incluye los 3 s de lectura y el minuto), la escala de rarezas con los cinco niveles, sus puntos y sus colores de estrella, y "El viaje en el tiempo" (1 punto = 1 año, hasta 1850), sin animación de aparición al hacer scroll (design.md, decisión 1). Tests: los tres encabezados, los cinco niveles con sus puntos y el texto de los 3 segundos
- [x] 8.3 Verificación en navegador a 1280 × 800 y a 360 × 640: abrir `/` → sin scroll se ven el letrero, el lema y el botón "Jugar", y no se ve "Cómo se juega"; tras hacer scroll se ven "Cómo se juega", "Reliquia" con 10 puntos y la mención a 1850 (capturas)

## 9. Integración y revisión del movimiento

- [ ] 9.1 Actualizar `e2e/day.spec.ts`: instalar `page.clock` y adelantarlo 60 s para cerrar cada pregunta en lugar de pulsar "Terminar", comprobar el contador de respuestas en lugar de la lista, pulsar "Viajar" en lugar de "Siguiente" y mantener las comprobaciones de la Reliquia y de Resultados. Verificar que `pnpm test:e2e` pasa
- [x] 9.2 Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build` y verificar que todos terminan sin errores ni avisos
- [x] 9.3 Revisión del movimiento con la skill `impeccable` (revisor de movimiento): grabar una partida completa en el navegador (portada → lectura → respuestas → últimos segundos → estrellas → salto → pregunta 2 → llegada → `/resultados`) con capturas seguidas, compararla momento a momento con krillion.io y corregir lo que la revisión marque como material, dejando en el informe las capturas y el resultado

## Workflow follow-up

- Archivar el cambio con `/opsx:archive` cuando esté revisado y fusionado.
