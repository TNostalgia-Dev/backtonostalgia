# Proposal

## Why

Queremos lanzar **Back to Nostalgia**, un juego web diario en español de respuestas raras (inspirado en la mecánica de oneinamoon.com) en el que la puntuación se convierte en un viaje atrás en el tiempo: cuantos más puntos consigues, más años retrocedes desde el año actual. El repositorio está vacío; este cambio define el producto mínimo jugable (MVP) y la base técnica y de calidad sobre la que construiremos el resto.

## What Changes

- **Reto diario**: 3 preguntas al día, iguales para todos, que cambian a las 09:00 (hora de Madrid). Una sola partida por día. Cada pregunta: 3 s de lectura y 60 s para responder.
- **Respuestas múltiples**: durante el minuto el jugador envía tantas respuestas como quiera. Solo se aceptan respuestas que estén en la lista cerrada de la pregunta; las inválidas y las repetidas se rechazan sin penalización. Comparación insensible a mayúsculas y tildes. Si lo escrito se parece mucho a una respuesta válida, aparece una sugerencia para autocompletar. Los sinónimos que son palabras distintas cuentan como respuestas distintas.
- **Rareza fija y oculta**: cada respuesta tiene una rareza fija asignada en el contenido (1, 2, 3, 5 o 10 puntos; solo una respuesta de 10 por pregunta). La rareza no se revela hasta que termina la pregunta.
- **Viaje en el tiempo**: 1 punto = 1 año. Año de destino = año actual − puntos totales, con un límite inferior provisional de 1850. La pantalla final adopta la estética de la época alcanzada y muestra curiosidades de ese año.
- **Jugador sin registro**: cuenta anónima automática, con opción de vincular un email (enlace mágico) para sincronizar dispositivos.
- **Progreso**: rachas, estadísticas personales, % de jugadores que dieron cada respuesta y texto para compartir sin spoilers.
- **Audio retro** generado con Web Audio API (efectos y música), con controles para silenciar.
- **Privacidad (RGPD)**: política de privacidad, datos mínimos, borrado de datos a petición del jugador; sin publicidad ni analítica de terceros.
- **Contenido inicial**: preguntas, listas de respuestas con rareza y curiosidades por año generadas para las primeras semanas.
- **Base técnica**: Vite + React + TypeScript + Tailwind, Supabase (entornos dev y prod), despliegue en Vercel, PWA móvil primero, CI en GitHub Actions (Prettier, ESLint, tests) y análisis con SonarQube en Docker.

Fuera de alcance de este cambio: archivo de días anteriores, grupos y ranking global, panel de administración, multijugador, skins y misiones semanales, otros idiomas.

## Capabilities

### New Capabilities

- `daily-challenge`: ciclo diario de 3 preguntas, cambio a las 09:00 Europe/Madrid, una partida por jugador y día, temporización de lectura y respuesta controlada por el servidor.
- `answer-input`: envío de respuestas múltiples, validación contra la lista cerrada, normalización, rechazo de inválidas y repetidas, sugerencias de autocompletado y secreto de la lista.
- `rarity-scoring`: niveles de rareza fijos y sus puntos, unicidad de la rareza máxima, revelado al terminar cada pregunta y cálculo de la puntuación.
- `time-travel-results`: conversión de puntos en años, límite inferior, pantalla final con estética de época y curiosidades del año.
- `player-account`: identidad anónima, vinculación opcional por email y borrado de datos.
- `player-progress`: rachas, estadísticas personales, porcentaje de jugadores por respuesta y texto para compartir.
- `game-audio`: efectos de sonido y música sintetizados y sus controles.
- `privacy-compliance`: política de privacidad y requisitos RGPD visibles para el jugador.

### Modified Capabilities

Ninguna (no hay specs existentes).

## Impact

- **Código nuevo**: aplicación frontend completa (`src/`), migraciones y funciones de base de datos de Supabase (`supabase/`), contenido (`content/`).
- **Dependencias**: React, Vite, TypeScript, Tailwind CSS, `@supabase/supabase-js`, Vitest, Testing Library, Playwright, ESLint, Prettier.
- **Sistemas externos**: dos proyectos de Supabase en la nube (dev y prod, región UE), Vercel (preview + producción), GitHub (repositorio privado, Actions), SonarQube Community en Docker.
- **Seguridad**: las listas de respuestas y rarezas nunca se exponen al cliente; toda validación y puntuación ocurre en la base de datos.
