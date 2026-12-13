# Tasks

## 1. Portada

- [x] 1.1 `src/pages/HomePage.tsx`: primera pantalla con "3 temas · 1 minuto por tema" y "cuanto más rara la respuesta, más atrás viajas" (design, decisión 2). Verificación: test de `src/pages/HomePage.test.tsx` que busca las dos líneas nuevas.
- [x] 1.2 `src/pages/HomePage.tsx`: "Cómo se juega" con "Cada día hay 3 temas. Tienes 3 segundos para leer cada uno y 1 minuto para escribir todo lo que se te ocurra que encaje." El segundo párrafo queda en "Solo sabrás si tus respuestas valen: su rareza la descubres al acabar el minuto, cuando se encienden como estrellas.", sin la frase que repetía el primero. En "El viaje en el tiempo", "Al acabar cada tema pulsas «Viajar»". Verificación: test de `HomePage.test.tsx` que busca el texto nuevo y comprueba que no aparece "pregunta" en la portada.

## 2. Partida

- [x] 2.1 `src/pages/PlayPage.tsx`: el botón del revelado sin respuestas dice "Siguiente tema". Verificación: `src/pages/PlayPage.test.tsx` y `src/pages/PlayPage.audio.test.tsx` buscan el botón "Siguiente tema" y pasan.
- [x] 2.2 `src/game/AnswerInput.tsx`: en la lectura, el campo muestra "Lee el tema…". Verificación: test de `src/game/AnswerInput.test.tsx` para el escenario "Leer el tema".
- [x] 2.3 `src/game/Hud.tsx`: lista "Temas" y marcas "Tema N: …". Verificación: test de `src/game/Hud.test.tsx` para el escenario "Marcas del HUD con lector de pantalla" ("Tema 1: Retro").
- [x] 2.4 `src/game/StarReveal.tsx`: etiqueta accesible "Total del tema: N puntos". Verificación: `src/game/StarReveal.test.tsx` y los tests de `PlayPage` que buscan esa etiqueta pasan con el texto nuevo.
- [x] 2.5 `src/game/gameApi.ts`: "Ya tienes un tema en marcha.", "Los temas se juegan en orden." y "Este tema no existe.". Verificación: la tabla de mensajes de `src/game/gameApi.test.ts` pasa con los tres textos nuevos.

## 3. Resultados y privacidad

- [x] 3.1 `src/pages/ResultsPage.tsx`: lista "Desglose por tema" y title "Jugadores que cerraron este tema y dieron esta respuesta". Verificación: `src/pages/ResultsPage.test.tsx` busca la lista "Desglose por tema" y pasa.
- [x] 3.2 `src/pages/PrivacyPage.tsx`: "la hora de cada tema". Poner en `PRIVACY_UPDATED` (`src/content/privacy.ts`) la fecha del día en que se hace el cambio. Verificación: `src/pages/PrivacyPage.test.tsx` pasa y la página muestra la fecha nueva.
- [x] 3.3 `PRODUCT.md`: en "Operating Context", añadir que el juego llama "tema" a cada una de las 3 preguntas del día. Verificación: la sección lo dice.

## 4. E2E e integración

- [x] 4.1 Actualizar `e2e/day.spec.ts` ("Total del tema:", "Desglose por tema"), `e2e/groups.spec.ts` y `e2e/ranking.spec.ts` ("Siguiente tema"). Verificación: `pnpm test:e2e` en verde contra Supabase local.
- [x] 4.2 Buscar "pregunta" en las cadenas de `src/` que no son tests ni comentarios. Verificación: no queda ninguna cadena visible ni etiqueta accesible con "pregunta" (escenario "Ninguna «pregunta» a la vista").
- [x] 4.3 Comprobar en el navegador contra la app de desarrollo (`pnpm dev`, Supabase dev) como jugador anónimo, con la skill verificar-en-navegador:
  - abrir http://localhost:5173/ a 360 × 640: se ven "3 temas · 1 minuto por tema" y "cuanto más rara la respuesta, más atrás viajas" sin cortes raros;
  - pulsar "Cómo se juega": se ve "Cada día hay 3 temas. Tienes 3 segundos para leer cada uno";
  - pulsar "Jugar": durante la lectura el campo muestra "Lee el tema…";
  - dejar cerrar el tema sin responder: el revelado muestra el botón "Siguiente tema", y al pulsarlo empieza la lectura del tema 2;
  - si hoy ya se ha jugado con ese jugador, usar uno anónimo nuevo (otro contexto del navegador).
  - Verificación: captura de cada paso, sin errores en la consola.
- [x] 4.4 Comprobaciones finales. Verificación: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test:coverage` (cobertura ≥ 80 %) y `pnpm build` en verde.

## Workflow follow-up

- Archivar el cambio con `/opsx:archive` cuando el PR esté fusionado.
