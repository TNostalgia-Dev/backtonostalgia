# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Público general hispanohablante al que le gustan los juegos diarios y de trivia, sin una edad concreta. Juega un rato al día, sobre todo desde el móvil (PWA, móvil primero), sin registrarse.

## Product Purpose

Back to Nostalgia es un juego web diario de respuestas raras. Cada día hay 3 preguntas, iguales para todos, y en cada una el jugador tiene 1 minuto para escribir tantas respuestas como se le ocurran. Cada respuesta válida tiene una rareza oculta que vale puntos, y cada punto lleva al jugador un año atrás en el tiempo. Una partida bien jugada termina con un viaje lejos en el pasado, se comparte sin destripar las respuestas y hace que el jugador vuelva al día siguiente.

## Positioning

Premia lo raro y no lo común: las respuestas menos obvias valen más. Además, la puntuación no es un número suelto, sino un viaje en el tiempo. El año al que llegas cambia la estética de la pantalla final y trae un hecho positivo de ese año con su foto: ciencia, cultura, deporte o vida cotidiana, sin guerras ni desgracias.

## Operating Context

- El reto cambia cada día a las 09:00, hora de Madrid. Se juega una sola partida al día.
- En la interfaz, cada una de las 3 preguntas del día se llama "tema" ("3 temas · 1 minuto por tema", "Siguiente tema"), porque el enunciado es un tema como «Aves» y no una pregunta.
- Cada pregunta tiene 3 s de lectura y 60 s de respuesta, y el tiempo lo controla el servidor.
- El jugador escribe deprisa con el teclado del móvil. Recibe al momento la respuesta aceptada, repetida o no válida y sugerencias de autocompletado (aceptables con Tab o con un toque).
- Al cerrar cada pregunta se revelan la rareza y los puntos de cada respuesta, y la Reliquia.
- Al terminar las tres hay una animación de viaje y una pantalla de resultados con el tema de la época.
- El resultado se comparte como texto, sin spoilers, típicamente en chats.

## Capabilities and Constraints

- **Rarezas:** "Lo de siempre" (1), "De ayer" (2), "Retro" (3), "Vintage" (5) y "Reliquia" (10). Hay una sola Reliquia por pregunta y la rareza no se revela hasta cerrar la pregunta.
- **Respuestas:** solo cuentan las de la lista cerrada de cada pregunta. Las no válidas y las repetidas se rechazan sin penalización. La comparación ignora mayúsculas y tildes. Una respuesta puede tener alias (sinónimos, plurales, formas coloquiales): al enviar uno, cuenta a la primera como su forma principal y puntúa una sola vez.
- **Viaje:** año de destino = año del reto − puntos, con un límite inferior de 1800. Hay temas visuales por época: "Siglo XIX" para 1800–1899 y uno por década de los 1900 a los 2020.
- **Identidad:** anónima y automática. Para jugar desde varios dispositivos, el jugador crea un código de cuenta (sin email ni contraseña) y lo escribe en los demás. Puede borrar sus datos.
- **Progreso:** rachas, estadísticas personales y % de jugadores que dieron cada respuesta.
- **Ranking global:** clasificación de hoy, de la semana, del mes y de siempre por suma de puntos de los retos terminados. Solo lo ven y aparecen en él quienes se ponen un nombre en "Tu cuenta": es opcional y único en todo el juego, y se puede cambiar o quitar. Sin nombre se juega igual, pero no se ve el ranking. Las respuestas de los demás no se ven en el ranking. Un nombre ofensivo se retira y se bloquea con un comando de administración (`pnpm admin:block-name`).
- **Grupos:** cualquier jugador puede crear un grupo o unirse con su código de 6 letras o su enlace de invitación, sin registrarse. Tiene hasta 50 miembros y se puede estar en 5 grupos. Cada miembro tiene un nombre propio en cada grupo, independiente del del ranking global y único dentro del grupo. El grupo tiene su propio ranking con los mismos periodos que el global. En "Hoy", quien ya ha terminado el reto ve las respuestas del día de los demás miembros. Lo administra quien lo crea: cambia su nombre y expulsa, y un expulsado no puede volver. Si sale el administrador, la administración pasa al miembro más antiguo. Solo los miembros ven el grupo.
- **Audio:** solo efectos de sonido, sintetizados con Web Audio API, con un único interruptor "Sonido" para activarlos o silenciarlos.
- **Seguridad:** las listas de respuestas y sus rarezas nunca llegan al cliente. Toda la validación y la puntuación ocurren en la base de datos (Supabase).
- **Contenido:** el contenido de cada día vive en `content/days/*.json`. El repositorio debe ser privado.
- **Fuera de alcance por ahora:** archivo de días anteriores, panel de administración, multijugador, otros idiomas.
- La especificación completa está en `openspec/specs/`.

## Brand Commitments

- Nombre: **Back to Nostalgia**.
- Logo oficial: el letrero de neón "BACK TO NOSTALGIA" de la cabecera (letras perfiladas en amarillo y magenta con una flecha hacia atrás y "TO" pequeño), hecho en texto y SVG con las fuentes y colores del sistema.
- Tono: español cercano y con tuteo, frases cortas y un toque de humor ("¡Dentro!", "Ya la tienes", "Te has quedado en el presente").
- Sin dependencias de terceros que rastreen o carguen recursos externos: sin publicidad, sin analítica de terceros y con las fuentes alojadas en el propio proyecto (RGPD). Las fotos de los hechos se sirven desde Supabase, no desde sus webs de origen.
- Las fotos son de dominio público o con licencia libre (CC0, CC BY, CC BY-SA). La pantalla final solo muestra la foto y el hecho; el autor, la licencia y el original de cada una están en la página de créditos (`/creditos`).

## Evidence on Hand

- Contenido real de los primeros días y unos 20 hechos con foto por año, de 1800 a 2026, en el repositorio privado de contenido (`days/` y `years/`).
- No hay testimonios, cifras de jugadores ni prensa. No hay que inventarlos.

## Product Principles

1. **La rareza es la gracia.** Todo debe empujar a pensar en la respuesta menos obvia, y el revelado tiene que premiarla, sobre todo la Reliquia.
2. **Un ritual corto y diario.** Abrir, jugar tres minutos, ver adónde has viajado y compartirlo. Nada debe alargar ni entorpecer ese ciclo.
3. **Justo para todos.** El mismo reto y el mismo tiempo para cada jugador. El servidor manda y las respuestas no se filtran.
4. **Sin fricción de entrada.** Se juega sin registrarse. La cuenta es opcional y solo sirve para conservar el progreso.
5. **Respeto por los datos.** Datos mínimos, nada de rastreo y borrado a petición del jugador.

## Accessibility & Inclusion

- Hay que respetar `prefers-reduced-motion`: sin animación de viaje ni efectos de movimiento.
- Los temporizadores, los avisos de respuesta y el viaje se anuncian a lectores de pantalla (roles `timer` y `status`, regiones vivas).
- Todo se puede usar con el teclado (Enter envía y Tab acepta la sugerencia), con el foco visible.
- El sonido es opcional y se controla por separado. Ninguna información depende solo del audio.
