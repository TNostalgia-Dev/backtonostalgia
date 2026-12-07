# Design

## Context

La regla de parecido de la sugerencia vive hoy en tres sitios, que deben coincidir:

- **Servidor:** `public.suggest_answer`, definida por última vez en `20261207011500_alias_a_la_primera.sql`. Para el texto normalizado de longitud *n*, busca entre todas las formas de las respuestas que el jugador aún no ha dado. Una forma vale si `levenshtein(texto, forma) <= (n <= 5 ? 1 : 2)` o, con *n* ≥ 4, si es un prefijo al que le faltan de 1 a 3 caracteres. Gana la de menor distancia y, a igualdad, la de forma principal menor.
- **Validador** (`scripts/content/similarity.ts`): `nearDistance` y `nearPairs` usan el mismo umbral, con la longitud de la forma más corta, para avisar de formas casi iguales.
- **Sonda** (`generador/sonda.js`, repositorio de contenido): copia la regla del servidor para decir qué entradas de `obvias` puntúan, sugieren o no dan nada.

## Goals / Non-Goals

**Goals:**

- Que la sugerencia deje de proponer palabras que solo se parecen por letras sueltas, sin perder las erratas reales.
- Una única regla, escrita igual en los tres sitios y probada en cada uno.

**Non-Goals:**

- Cambiar la compleción de prefijo, el orden entre candidatas, el límite de 150 consultas o el mínimo de 3 caracteres.
- Sugerir por significado (sinónimos): eso lo cubren los alias del contenido.
- Agrupar o filtrar los avisos del validador por pareja de respuestas: es el cambio `avisos-por-pareja-de-respuestas`.

## Decisions

### 1. La regla mixta

Para el texto normalizado de longitud *n*, una forma *f* vale por distancia si se cumplen las dos condiciones:

- `levenshtein(texto, f) <= (n <= 7 ? 1 : 2)`;
- `n >= 7`, o el primer carácter del texto es igual al de *f*.

La regla de prefijo no cambia.

Medido sobre las formas de una palabra de los días 8 a 27 (8032 formas, erratas sintéticas de una edición):

| Regla | Errata en cualquier letra | Errata desde la 2.ª letra | Sugerencias absurdas que quedan (de 11) |
|---|---|---|---|
| Actual | 98,8 % | 99,2 % | 10 |
| Primera letra igual siempre | 61,7 % | 99,4 % | 5 |
| Primera letra igual y distancia 2 desde 8 | 61,7 % | 99,4 % | 1 |
| Distancia 2 desde 8, sin condición de letra | 98,8 % | 99,2 % | 3 |
| **Mixta** (elegida) | **84,8 %** | **99,4 %** | **1** ("lana" → "Lona") |

**Alternativas descartadas:**

- **Exigir siempre la primera letra:** pierde las erratas en la primera letra de las palabras largas ("rscalera" → "Escalera"), que la mixta conserva.
- **Solo subir a 8 la distancia 2:** deja "jarra" → "Marra" y "maleta" → "Paleta", que cambian la primera letra a distancia 1.

En la sonda, una errata sintética en la primera letra de una palabra corta deja de sugerirse. Es el precio aceptado: en una palabra corta, cambiar la primera letra suele dar otra palabra, no una errata.

### 2. El validador usa la misma regla, con la longitud de la más corta

`nearDistance(a, b)` pasa a devolver 1 o 2 con el corte en 7 caracteres, y se añade la condición de la primera letra cuando la más corta tiene menos de 7.

`nearPairs` sigue buscando candidatos con variantes por borrado, con la profundidad nueva (1 hasta 7 caracteres, 2 desde 8). Después filtra por la condición de la primera letra, así que el índice no necesita cambiar de estructura. El test de fuerza bruta de `similarity.test.ts` compara con la regla nueva.

**Alternativa descartada:** dejar el aviso con el umbral antiguo. Avisaría de parejas que ya no pueden confundirse en la sugerencia, que es justo lo que el aviso quiere señalar.

### 3. Migración nueva, sin tocar las anteriores

`AAAAMMDDHHMMSS_sugerencias_mas_precisas.sql` redefine `public.suggest_answer` con `create or replace`. Copia el cuerpo actual y cambia solo la condición de distancia; mantiene `security definer`, `search_path = ''`, `revoke`/`grant` y el límite de 150. Se aplica en dev y en prod como la de alias: `migration list` antes y `db push --remote` desde un árbol cuyo historial coincida con el remoto.

### 4. La sonda sigue la regla

`generador/sonda.js` cambia su función `classify` para usar la regla mixta. Volver a pasar la sonda por los días que aún no se han jugado confirma que ninguna entrada de `obvias` deja de puntuar. No puede pasar, porque un alias exacto no depende del umbral, pero lo que antes salía como SUGIERE puede pasar a NADA.

## Risks / Trade-offs

- **Erratas en la primera letra de palabras de 3 a 6 caracteres dejan de sugerirse** ("rato" por "gato"). → El jugador ve "No está en la lista" y puede reescribir; antes veía a menudo una sugerencia equivocada. Medido: el 99,4 % de las erratas desde la segunda letra se conservan.
- **Erratas de dos letras en palabras de 6 o 7 caracteres dejan de sugerirse** ("telfono" por "teléfono" sí, porque está a distancia 1; "tlefno", no). → Son raras y más difíciles de distinguir de otra palabra.
- **Cambia qué parejas avisa el validador.** El número de parejas avisadas baja de unas 3375 a unas 1710. → Lo comprueba `content:check` antes y después; el cambio de avisos parte de esta cifra.
- **Dos copias de la regla fuera de la base de datos** (validador y sonda). → Los tests del validador y la sonda se actualizan en el mismo cambio, y la regla queda escrita en la spec "Umbral de parecido de la sugerencia".

## Migration Plan

1. Migración en Supabase local y `pnpm db:test`.
2. Push a dev desde el árbol cuyo historial coincida con dev. Comprobar en el navegador contra dev.
3. Con el visto bueno del usuario, push a prod tras `migration list`.
4. **Vuelta atrás:** una migración que restaure la versión de `20261207011500_alias_a_la_primera.sql`.
