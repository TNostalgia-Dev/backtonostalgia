# Design

## Context

- El contenido de cada día sale de un script `generador/AAAA-MM-DD.js` del repositorio privado `backtonostalgia-contenido`. El script llama a `writeDay` de `generador/lib.js`, que:
  - escribe `days/AAAA-MM-DD.json`;
  - añade el singular y el plural de cada forma;
  - falla si una entrada de `obvias` no coincide con ninguna respuesta;
  - avisa de lo obvio que acaba en Vintage o en la Reliquia.
- `generador/check-day.sh` valida un solo día con el validador del juego. `generador/sonda.js` dice qué obvias puntúan y cuántas respuestas llegan a cada rareza.
- `generador/README.md` y `generador/DECISIONES.md` recogen las reglas y lo que el usuario ya decidió para los días 6 a 27. Este cambio sigue esas reglas sin tocarlas.
- `pnpm content:check` exige días consecutivos y rechaza los enunciados vetados por su huella (`scripts/content/retired-prompts.json`). `content:push` no modifica un día ya jugado (`day_already_played`) y admite `--from`.
- Este repositorio es público. Nada de lo que se escribe en él (artefactos de OpenSpec, commits, PR) puede llevar un enunciado, una respuesta o una rareza de un día no jugado.
- El calendario de 182 días y 546 temas ya lo aprobó el usuario. Está en el borrador local `cal-1.tsv` … `cal-6.tsv`, en el scratchpad de la sesión que lo preparó. `checkcal.ts` comprueba lo siguiente:
  - fechas consecutivas;
  - ningún enunciado repetido;
  - ningún enunciado vetado, ya jugado o publicado en el historial.

## Goals / Non-Goals

**Goals:**

- Que cada día del 2026-12-28 al 2027-06-27 pase `check-day.sh` sin errores y `sonda.js` sin obvias que no puntúen.
- Que dos agentes distintos hayan revisado la rareza de cada respuesta: el que genera y el que revisa.
- Que los días del 28 al 31 de diciembre estén en prod antes de las 09:00 del 28 de diciembre.

**Non-Goals:**

- Cambiar el validador, el generador, la base de datos o las reglas de `daily-content`. Si hace falta, será otro cambio.
- Cargar en prod sin el visto bueno del usuario.
- Ajustar la rareza con datos reales de juego.

## Decisions

### 1. El calendario solo vive en el repositorio privado

El calendario se copia a `generador/CALENDARIO.md` del repositorio de contenido, con una fila por día (fecha, tres temas y, si la tiene, la fecha señalada) y una lista de **temas de reserva**. En este repositorio, las tareas solo nombran tandas y fechas.

- **Alternativa descartada:** ponerlo en este `design.md`, como en el cambio `contenido-amplio-con-alias`. Publicaría los temas de seis meses.

### 2. Un subagente generador por cada par de días

Se mantiene la unidad de trabajo de los días 6 a 27, que funcionó: 6 temas por agente. Cada agente recibe:

- las filas de su par de días;
- la orden de leer `generador/README.md`, `DECISIONES.md`, `lib.js` y un día de ejemplo (`2026-12-25.js`).

Cada agente tiene que:

- **Cerradas:** descargar la fuente (Wikipedia, INE, UAI, federaciones, discografías oficiales…) y no escribir de memoria. Apunta en un comentario la fuente, la fecha de consulta y el recuento.
- **Categoría:** incluir todos los miembros que existen. Cuando el conjunto es abierto, todos los que un jugador podría escribir razonablemente.
- **Propiedad:** llegar a 300 respuestas reales, sin relleno.
- **Obvias:** escribirlas antes de mirar las respuestas, con el mínimo del README.
- **Validar:** ejecutar `node generador/<día>.js`, `check-day.sh` y `sonda.js` hasta quedar sin errores ni avisos pendientes.
- **Dudas:** devolverlas en su informe, nunca escribirlas en `DECISIONES.md`.

Cada agente escribe solo sus dos ficheros. Así pueden trabajar varios en paralelo sin chocar. El orquestador junta las dudas en `DECISIONES.md` y hace los commits.

- **Alternativa descartada:** un agente por tanda o por semana. Tendría demasiado contexto y se volvería menos cuidadoso con las listas largas.

### 3. Criterio único de rareza

Todos los agentes, generadores y revisores, usan la misma escala. La referencia es un jugador cualquiera de España, con un minuto para escribir:

| Rareza                | Criterio                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Lo de siempre (1 pt)  | Lo que escribiría casi todo el mundo en los primeros segundos                                                            |
| De ayer (2 pt)        | Lo que sale enseguida al pensar un poco                                                                                  |
| Retro (3 pt)          | Conocido, pero no lo primero que se escribe                                                                              |
| Vintage (5 pt)        | Poco conocido, de especialista o de la cola larga                                                                        |
| Reliquia (10 pt)      | Una sola por tema. Válida, sorprendente y con gracia: que alguien pueda darla y que, al verla, se piense "claro, ¡también!" |

- **Propiedad:** se aplican los rangos del README (9–20, 20–50, 100–300 y el resto).
- **Cerradas y categorías cortas:** el reparto es proporcional. En una lista de 50 elementos, unos 5 en "Lo de siempre", unos 10 en "De ayer", unos 20 en "Retro" y el resto en "Vintage".
- **Alias:** un alias común decide la rareza de su respuesta, como dice el README.

### 4. Revisión independiente por tanda

Cuando una tanda está generada, la revisa un subagente que no generó ninguno de sus días. Lo hace tema a tema:

- **Cerradas:** vuelve a descargar la fuente y compara el recuento y los miembros.
- **Rareza:** recorre las cinco rarezas buscando respuestas mal puestas, sobre todo lo muy conocido en "Retro" o "Vintage" y lo raro en "Lo de siempre".
- **Reliquia:** comprueba que es válida y que tiene gracia.
- **Alias:** que sean correctos y que ninguno junte dos cosas distintas.
- **Enunciado:** que no hable del pasado y que no sea ambiguo.
- **Contenido:** nada inapropiado ni de mal gusto, y nada de relleno en las de propiedad.

El revisor corrige los errores objetivos: miembros que faltan, rarezas claramente mal puestas o alias erróneos. Después vuelve a ejecutar `check-day.sh` y `sonda.js`, y devuelve lo discutible como duda para el usuario.

- **Alternativa descartada:** que el generador se revise a sí mismo. Tiende a dar por buena su propia estimación de rareza, que es justo lo que el usuario pidió revisar.

### 5. Revisión global al final

Con los 182 días hechos, el orquestador:

- ejecuta `pnpm content:check --todos` y `sonda.js` en todos los días;
- saca una tabla por tema con el número de respuestas de cada rareza y marca las que se salen de los rangos de la decisión 3;
- lee las listas de "Lo de siempre" y "De ayer" y la Reliquia de los 546 temas, para que la escala sea coherente entre días;
- busca solapes entre días cercanos.

Corrige lo que encuentre y lo anota en `DECISIONES.md`.

### 6. Sustitución de temas

Un tema se sustituye por uno de la reserva de `CALENDARIO.md` en estos casos:

- una pregunta de propiedad no llega a 300 respuestas sin relleno;
- una cerrada no tiene una fuente verificable;
- la fecha señalada no se cumple (por ejemplo, la final de Eurovisión o de la Champions de 2027 cae otro día). En ese caso, primero se intenta intercambiar con un día cercano de la misma tanda.

Antes de usar un tema nuevo, se pasa por `checkcal.ts`, que se copia a `generador/`. La sustitución se anota en `DECISIONES.md` y se le cuenta al usuario en el resumen de la tanda.

### 7. Tandas, orden y cargas

| Tanda | Días                       |
| ----- | -------------------------- |
| 1     | 2026-12-28 a 2027-01-31    |
| 2     | febrero                    |
| 3     | marzo                      |
| 4     | abril                      |
| 5     | mayo                       |
| 6     | junio hasta el día 27      |

- En la tanda 1, los días 28 a 31 de diciembre van primero, con su revisión. Se cargan en dev y, con el visto bueno del usuario, en prod antes de las 09:00 del 28. El resto de la tanda sigue después.
- Cada tanda se carga en dev cuando está revisada. Como los días tienen que ser consecutivos, solo se carga una tanda completa.
- Cada tanda pasa a prod con `--confirm-prod` y el visto bueno del usuario. Usa `--from` desde el primer día de la tanda.

### 8. Commits

- **Repositorio privado:** un commit por tanda generada y otro por su revisión, con un mensaje que nombra las fechas y no los temas.
- **Este repositorio:** solo los artefactos de OpenSpec, con las tareas marcadas por fecha.
- **Ningún commit** lleva una línea de coautor.

## Risks / Trade-offs

- **[El borrador del calendario está en el scratchpad y se puede borrar]** → La primera tarea lo copia al repositorio privado. Si ya no está, se reconstruye a partir de la conversación en la que se aprobó.
- **[Fechas de 2027 sin confirmar: Eurovisión, final de la Champions, Óscar, Goya, calendario de F1]** → Se comprueban al generar esa tanda y se aplica la decisión 6.
- **[Cerradas de temporada (2026-2027) o de fuentes que cambian]** → Se usa la fuente a la fecha de consulta, anotada en el comentario. Si la temporada no está cerrada (por ejemplo, el calendario de F1 de 2027), se sustituye el tema.
- **[Revisitas de temas ya jugados o publicados (unos 18)]** → El usuario las aceptó. El enunciado es distinto y no está vetado, y las listas, los alias y las rarezas son nuevos.
- **[Coste y tiempo: unas 90 ejecuciones de generación y 6 de revisión]** → El usuario lo autorizó. Se lanzan varios agentes en paralelo dentro de cada tanda.
- **[Un subagente falla o se queda corto]** → El orquestador comprueba que `check-day.sh` y `sonda.js` den limpio antes de aceptar sus días, y relanza el par si no.
- **[Una escala de rareza que cambia de un día a otro]** → El criterio único de la decisión 3 va en el encargo de cada agente, y la revisión global (decisión 5) compara entre días.

## Migration Plan

1. Cargar cada tanda en dev con `pnpm content:push --env dev --from <primer día>` y comprobar que sus días salen `updated` y los anteriores `unchanged`.
2. Con el visto bueno del usuario, `--env prod --confirm-prod --from <primer día>`.
3. **Marcha atrás:** un día que aún no se ha jugado se corrige regenerándolo y volviéndolo a cargar. Un día jugado no se puede cambiar.

## Open Questions

- Las fechas exactas de los eventos de 2027. Se resuelven al generar cada tanda, con la decisión 6.
