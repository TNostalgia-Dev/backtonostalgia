# Design

## Context

Ver proposal.md, "Why". El enunciado llega al cliente tal cual está en el contenido (`prompt`) y se pinta en la tarjeta de juego, en el revelado, en los resultados y en los grupos. El cliente no recibe el tipo de pregunta (`kind`) ni nada que indique el género gramatical del tema. Los textos que dicen "pregunta" están escritos a mano en ocho componentes y en `gameApi.ts`, y los tests unitarios y e2e los buscan por su texto exacto o por su nombre accesible.

## Goals / Non-Goals

**Goals:**

- Que la portada y el juego describan lo que se juega de verdad: un tema sobre el que se escribe todo lo que se te ocurra.
- Que el cambio sea solo de textos en el cliente, sin desplegar nada en Supabase.

**Non-Goals:**

- Reescribir enunciados del contenido o volver a cargar días.
- Añadir una consigna fija en la tarjeta de juego. Se descartó en la exploración: la portada ya explica qué hacer.
- Renombrar "pregunta" en el código (`QuestionStage`, `question`, tablas `questions`) o en las specs.

## Decisions

### 1. "Tema" solo en lo que ve el jugador; "pregunta" sigue siendo el término interno

El cambio afecta a los textos visibles y a las etiquetas accesibles. Las specs siguen usando "pregunta" como concepto del dominio (unas 230 veces). Solo cambian las frases que citan textos literales de pantalla ("Siguiente pregunta", "3 preguntas con 1 minuto"), y un requisito nuevo en `daily-challenge` fija la regla.

- Alternativa: renombrar también el código y las specs. Se descarta porque es un cambio enorme sin efecto para el jugador y con riesgo de conflictos con otras ramas.

### 2. Textos nuevos

| Sitio | Antes | Después |
|---|---|---|
| Portada, primera pantalla | 3 preguntas · 1 minuto / cuanto más rara, más atrás viajas | 3 temas · 1 minuto por tema / cuanto más rara la respuesta, más atrás viajas |
| Portada, "Cómo se juega" | Cada día hay 3 preguntas. Tienes 3 segundos para leer cada una y 1 minuto para responder. | Cada día hay 3 temas. Tienes 3 segundos para leer cada uno y 1 minuto para escribir todo lo que se te ocurra que encaje. |
| Portada, "El viaje en el tiempo" | Al acabar cada pregunta pulsas «Viajar» | Al acabar cada tema pulsas «Viajar» |
| Revelado sin respuestas | Siguiente pregunta | Siguiente tema |
| Campo en la lectura | Lee la pregunta… | Lee el tema… |
| HUD (accesible) | Preguntas / Pregunta N: … | Temas / Tema N: … |
| Revelado (accesible) | Total de la pregunta: N puntos | Total del tema: N puntos |
| Resultados (accesible) | Desglose por pregunta | Desglose por tema |
| Resultados (title del %) | Jugadores que cerraron esta pregunta y dieron esta respuesta | Jugadores que cerraron este tema y dieron esta respuesta |
| Errores del juego | Ya tienes una pregunta en marcha. / Las preguntas se juegan en orden. / Esta pregunta no existe. | Ya tienes un tema en marcha. / Los temas se juegan en orden. / Este tema no existe. |
| Privacidad | la hora de cada pregunta | la hora de cada tema |

El segundo párrafo de "Cómo se juega" pierde su primera frase ("Escribe todas las respuestas que se te ocurran."), que repetía el primero, y queda: "Solo sabrás si tus respuestas valen: su rareza la descubres al acabar el minuto, cuando se encienden como estrellas."

### 3. Los comentarios del código no se tocan

Los comentarios que dicen "pregunta" describen el dominio interno y se quedan así. Solo cambian las cadenas visibles y las que comprueban los tests.

## Risks / Trade-offs

- [Un texto con "pregunta" se queda sin cambiar] → Antes de terminar, buscar "pregunta" en las cadenas de `src/` (sin comentarios ni tests). En el navegador, recorrer una partida completa buscando la palabra.
- [Los e2e buscan los textos antiguos y fallan] → Actualizarlos en el mismo cambio (`e2e/day.spec.ts`, `e2e/groups.spec.ts`, `e2e/ranking.spec.ts`).
- [Un tema largo con el texto nuevo "1 minuto por tema" en móvil de 360 px] → La línea tiene 27 caracteres: comprobar en el navegador a 360 px que no se parte de forma fea.

## Migration Plan

Despliegue normal del cliente. No hay migraciones ni carga de contenido. Para volver atrás basta con revertir el commit.
