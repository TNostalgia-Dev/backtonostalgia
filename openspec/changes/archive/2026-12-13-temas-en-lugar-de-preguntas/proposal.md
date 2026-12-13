# Proposal

## Why

Desde el 5 de diciembre de 2026, los enunciados `categoria` y `cerrada` son un tema sin verbo ("Aves", "Pokémon", "Provincias de España"), pero la portada anuncia "3 preguntas · 1 minuto" y el juego habla de "pregunta" en botones, avisos y lectores de pantalla. El jugador espera una pregunta, ve "AVES" y tiene que deducir qué hacer. Es más barato cambiar cómo el juego llama a lo que se juega que reescribir el contenido y volver a cargarlo en la base de datos.

## What Changes

- La primera pantalla de la portada pasa de "3 preguntas · 1 minuto" / "cuanto más rara, más atrás viajas" a "3 temas · 1 minuto por tema" / "cuanto más rara la respuesta, más atrás viajas".
- La sección "Cómo se juega" explica que cada día hay 3 temas y que hay que escribir todo lo que se te ocurra que encaje.
- Todo texto que ve u oye el jugador y dice "pregunta" pasa a decir "tema": el botón "Siguiente pregunta" pasa a "Siguiente tema", el campo en la lectura pasa de "Lee la pregunta…" a "Lee el tema…", y cambian también las etiquetas para lectores de pantalla del HUD, del revelado y de los resultados, los mensajes de error del juego y la política de privacidad.
- No cambian el contenido (`prompt`, `kind`), la base de datos, las funciones de Supabase ni los nombres internos del código: "pregunta" sigue siendo el término del dominio en el código y en las specs.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `daily-challenge`: la portada resume el reto como 3 temas con 1 minuto por tema, el avance sin respuestas cita el botón "Siguiente tema", y se añade un requisito para que la interfaz llame "tema" a cada pregunta del reto.
- `game-stage`: el botón del revelado sin respuestas pasa a ser "Siguiente tema".
- `scene-car`: el escenario sin respuestas cita el botón "Siguiente tema".

## Impact

- Código: `src/pages/HomePage.tsx`, `src/pages/PlayPage.tsx`, `src/pages/ResultsPage.tsx`, `src/pages/PrivacyPage.tsx`, `src/game/AnswerInput.tsx`, `src/game/Hud.tsx`, `src/game/StarReveal.tsx` y `src/game/gameApi.ts`. Solo cambian textos.
- Tests: los unitarios y los e2e que buscan esos textos (`HomePage`, `PlayPage`, `PlayPage.audio`, `ResultsPage`, `AnswerInput`, `Hud`, `StarReveal`, `gameApi`, `e2e/day`, `e2e/groups`, `e2e/ranking`).
- Sin migraciones, sin `content:push` y sin cambios en la API.
