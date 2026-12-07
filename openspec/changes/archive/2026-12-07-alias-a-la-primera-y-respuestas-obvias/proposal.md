# Proposal

## Why

Un jugador se quejó de que en "Cosas que hay en un aeropuerto" (6 de diciembre) no le funcionó ni "seguridad", ni "personas", ni "viajeros", ni "trabajadores", ni "tiendas". Al revisarlo salieron dos fallos que se suman:

- **El contenido no recoge lo que primero se le ocurre a cualquiera.** Las listas se generaron desde fuentes y no pensando en lo que escribe un jugador. Por eso hay "Tienda de jamones" pero no "Tienda", y "Vigilante" pero no "Seguridad". Las palabras generales (personas, trabajadores, tiendas, comida, seguridad) faltan en casi todas las preguntas de lugar de los días 6 a 27.
- **Un alias no puntúa a la primera.** "Viajeros" está, como alias de "Pasajero", pero el servidor no lo acepta: solo rellena el campo con una sugerencia y hay que pulsar Enter otra vez. Como los plurales suelen ser alias, en el aeropuerto solo 2 de 58 respuestas obvias de prueba puntúan con el primer Enter.

El resultado es que el juego parece arbitrario justo con las respuestas más básicas. El objetivo es tenerlo antes de las 09:00 del 8 de diciembre de 2026. El día 7 se juega con el contenido actual. Que los alias puntúen a la primera también ayuda en los días ya jugados (6 y 7), aunque su contenido no se pueda cambiar.

## What Changes

- **BREAKING (comportamiento):** `submit_answer` acepta un alias como su respuesta y lo registra con la forma principal: estado `accepted`, la etiqueta principal y una sola puntuación. Si esa respuesta ya está dada, sigue devolviendo `duplicate`. Esto deshace la decisión 2 de `contenido-amplio-con-alias` ("sugerencia y otro Enter").
- `suggest_answer` deja de sugerir a partir de un alias exacto, porque ese caso ya se acepta al enviar. La búsqueda aproximada sobre las formas principales y los alias no cambia.
- El generador del contenido declara automáticamente, como alias de cada respuesta, su plural (o su singular), salvo si choca con otra forma de la misma pregunta. Así un plural no depende de que alguien se acuerde de añadirlo.
- Repaso del contenido de los días 8 a 27, en las preguntas de `categoria` y de `propiedad`. Para cada pregunta se escribe primero, sin mirar el contenido, una lista de lo que primero se le ocurriría a cualquiera:
  - palabras generales: personas, gente, trabajadores, tiendas, comida, bebida, seguridad, baños, luces…;
  - las cosas más obvias;
  - formas coloquiales y cortas: tele, bici, boli, frigo;
  - plurales.

  Esa lista se cruza con el contenido y se añade lo que falte, con la rareza de lo obvio ("Lo de siempre" o "De ayer"). También se corrige la rareza de las respuestas obvias que hoy están como "Retro" o "Vintage", como "Vigilante" en el aeropuerto.
- `content:check` avisa cuando una pregunta de lugar ("Cosas que hay en un…") no tiene las palabras generales básicas.
- Orden de entrega: primero la migración y el día 8, antes de las 09:00 del 8 de diciembre de 2026; después, los días 9 a 27 por orden, cada uno antes de que se juegue.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `answer-input`: cambian varios requisitos:
  - "Solo respuestas de la lista cerrada": un alias enviado se acepta y puntúa como su forma principal;
  - "Normalización de mayúsculas y tildes": cambia el escenario "Plural declarado como alias";
  - "Sugerencia de autocompletado" deja de cubrir el alias exacto;
  - "Secreto de la lista de respuestas": el escenario "Sugerencia a partir de un alias" pasa a ser el de un alias aceptado.
- `daily-content`: se añade un requisito nuevo, las respuestas obvias:
  - las palabras generales y lo primero que se le ocurre a un jugador están en la lista;
  - singular y plural de cada respuesta, uno como forma principal y el otro como alias.

  También se ajusta la orientación de "Rareza por popularidad estimada": hoy pide de 9 a 12 respuestas "Lo de siempre" en una pregunta de propiedad, y puede que haya que ampliarla para que quepan las palabras generales.

## Impact

- **Base de datos:** nueva migración que redefine `public.submit_answer` y `public.suggest_answer`, con sus tests pgTAP en `supabase/tests/`. No cambia el esquema ni los permisos.
- **Frontend:** sin cambios previstos. `AnswerInput` ya muestra "¡Dentro!" con la etiqueta que devuelve el servidor. Hay que revisar los tests y `src/test/fakeGameApi.ts`, que imitan el flujo actual del alias.
- **E2E:** el test del alias en Supabase local pasa a esperar que se acepte a la primera.
- **Scripts del contenido:** aviso nuevo en `scripts/content/schema.ts` y `content:check`.
- **Repositorio privado `backtonostalgia-contenido`:** se cambian `generador/lib.js` (alias de singular y plural) y los scripts de los días 8 a 27, se regeneran los `days/*.json` y se cargan con `content:push`.
- **Rama:** este cambio va en una rama propia desde `main`, separada de `feat/hechos-historicos-con-foto`, que tiene trabajo sin commitear. Así la migración se puede desplegar sin esperar a esa rama. Supabase dev ya tiene aplicada la migración de esa rama (`20261206122548_hechos_del_ano`), y eso condiciona cómo se aplica la nueva (ver design.md).
- **Fuera del alcance:** el día 6 y los anteriores (ya jugados, no se pueden cambiar); las sugerencias aproximadas absurdas ("comida" → "Cómic"), que se tratarán en otro cambio; y guardar las respuestas rechazadas para saber qué escriben los jugadores.
