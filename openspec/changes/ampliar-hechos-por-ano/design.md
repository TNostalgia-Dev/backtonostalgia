# Design

## Context

- **Contenido.** `backtonostalgia-contenido/years/AAAA.json`, de 1800 a 2026, con 356 hechos. Todos están revisados y 351 tienen imagen. El formato y la huella de revisión (`reviewed`, el sha256 de texto, enlace e imagen) están en `scripts/facts/schema.ts`.
- **Herramientas que ya existen** (`scripts/facts/`):
  - `content:facts:check` valida;
  - `content:facts:images` busca una imagen en cascada para los hechos sin imagen y sin revisar;
  - `content:facts:review` abre la hoja de revisión local;
  - `content:facts:push --env local|dev|prod [--confirm-prod]` publica los revisados, quita los que ya no están y regenera `credits/<década>.json`.
- **Huella de revisión.** Un hecho aprobado que después se cambia (`changedSinceReview`) se retira del entorno en la siguiente carga hasta que se aprueba de nuevo.
- **Partidas.** `plays.fact_id` apunta a `year_facts.id` con `on delete set null`. Un id que desaparece hace que esa partida reciba otro hecho del año.
- **Las imágenes de la cascada** salen sobre todo de la P18 de Wikidata (272 de 351). Esa es la imagen del *tema*, y de ahí vienen las imágenes que no corresponden al hecho (ver proposal.md).

## Goals / Non-Goals

**Goals:**
- Que cada año de 1800 a 2026 tenga 10 hechos o más, revisados y publicados en prod.
- Que cada imagen se haya mirado y cumpla "Imagen correspondiente al hecho".
- Que el proceso deje constancia suficiente para repetirlo: criterios escritos y herramientas.

**Non-Goals:**
- Llegar a 20 hechos por año.
- Cambiar la pantalla final, la elección del hecho o el formato de los ficheros.
- Generar ilustraciones nuevas.

## Decisions

### 1. Los ids existentes no cambian y los hechos nuevos siguen la numeración

- **Hechos nuevos.** Toman el siguiente `AAAA-NN` libre del año.
- **Hechos que se corrigen.** Si un hecho actual solo necesita otro texto, otro enlace u otra imagen, conserva su id, así que las partidas que lo tienen siguen viéndolo, ya corregido.
- **Hechos que se descartan.** Si un hecho se descarta del todo, por falso o porque no cumple el criterio positivo, se borra y su id no se reutiliza.

Alternativa descartada: renumerar cada año en orden cronológico. Cambiaría el hecho de partidas ya jugadas sin ganar nada.

### 2. Criterios de revisión escritos en el repositorio del contenido

Un fichero `years/CRITERIOS.md` recoge lo que el agente comprueba antes de aprobar un hecho:
- el criterio positivo;
- el dato y el año en la fuente;
- el enlace;
- la imagen, con el orden de preferencia de la spec;
- la licencia;
- el texto alternativo;
- el reparto por ámbito y categoría.

Lo usan tanto el agente que escribe una tanda como el que la revisa, para que los dos midan igual. Va en el repositorio del contenido porque describe el contenido, no el código.

Pautas para escribir los hechos:
- Una sola cosa por hecho. Nada de «X y además Y», como el 1992-01.
- Texto de 60 a 160 caracteres, en presente histórico, como los actuales.
- La fuente principal es es.wikipedia. El enlace va al artículo del tema, no al del año.
- En cada año:
  - al menos 4 hechos de España o de Latinoamérica;
  - al menos 4 categorías distintas;
  - no más de 3 hechos de la misma categoría.
- En el siglo XIX tienen cabida las vacunas, los ferrocarriles, la fotografía, las óperas, las novelas y los nacimientos de artistas, científicos y deportistas. No cabe nada de independencias ni de guerras.

### 3. `content:facts:verify`: enlaces y hoja de miniaturas

```
pnpm content:facts:verify [--from AAAA] [--to AAAA] [--dir <carpeta>]
```

- **Enlaces de Wikipedia.** Se comprueban por lotes de hasta 50 títulos con la API de MediaWiki del idioma del enlace (`action=query&prop=pageprops&redirects`):
  - si el título no existe, la comprobación falla (`missing`);
  - si la página es de desambiguación, la comprobación falla (`pageprops.disambiguation`);
  - si el título es una redirección, solo se avisa.
- **Otros enlaces.** Se comprueban con un `GET` que tiene que responder 2xx.
- **Miniaturas.**
  - Si la imagen está en Commons (fuentes `wikidata`, `commons` y casi todas las `manual`), se pide la miniatura de 320 px con `Special:FilePath/<fichero>?width=320`.
  - Si no, se descarga `download_url` y se reduce con `sharp`, que ya es dependencia de desarrollo.
- **Hoja por año.** Se guarda en `.cache/verify/AAAA.png`, una carpeta que git ignora. Es una cuadrícula de 5 columnas. Cada celda lleva la miniatura sin recortar, encajada en 320 × 240, y debajo el id y los primeros caracteres del texto, rotulados con una capa SVG. Los hechos sin imagen llevan una celda "Ilustración".

  Así una década se revisa en 10 imágenes. La revisión mira la hoja y, si hay duda, la miniatura grande del hecho.
- **Caché y User-Agent.** Las respuestas de la API se guardan en caché como las de `content:facts:images`. Se usa el mismo User-Agent (`BN_FACTS_USER_AGENT` o el de por defecto).

Alternativas descartadas:
- Mirar las imágenes una a una: son unas 2.300 lecturas en lugar de unas 230.
- Comprobar la imagen solo por sus metadatos: el problema que este cambio quiere arreglar es precisamente el de imágenes con metadatos correctos que no corresponden al hecho.

### 4. `content:facts:approve`: aprobación del agente

```
pnpm content:facts:approve --year AAAA --ids AAAA-03,AAAA-07 [--dir <carpeta>]
```

- **Qué hace.** Pone la huella de revisión en los hechos indicados. Usa la misma acción `approve` que la hoja (`reviewActions.applyAction`), así que la huella se calcula igual.
- **Antes de aprobar,** comprueba el enlace de esos hechos con la lógica de `verify` y valida el fichero. Si algo falla, no aprueba ninguno.
- **Por qué con ids explícitos y no con todo el rango:** obliga a aprobar lo que se ha mirado, no lo que haya en el fichero.

Alternativa descartada: aprobar desde la hoja de revisión con el navegador. Funciona, pero son unos 2.000 clics automatizados, sin ganar nada sobre la CLI.

### 5. Producción por décadas con subagentes y revisión cruzada

```
piloto 1990-1999 (agente principal)  -> calibra criterios y herramientas
          |
          v
por cada década restante (subagentes en paralelo, cada uno con sus propios ficheros AAAA.json):
  autor:    hechos nuevos + repaso de los actuales + imagen de cada uno
            (content:facts:images y, si la de la cascada no corresponde, búsqueda en Commons)
            -> content:facts:verify y mirar la hoja -> deja la tanda sin aprobar
  revisor:  otro subagente, con CRITERIOS.md, comprueba cada hecho e imagen
            -> lista de problemas -> el autor (o el revisor) corrige
            -> content:facts:approve de los hechos que pasan
          |
          v
check + push dev por década + commit en el repositorio del contenido
          |
          v
pasada final completa (verify de 1800-2026, hojas de todos los años) -> push prod
```

- **Sin conflictos.** Cada subagente toca solo los ficheros de su década.
- **El agente principal** coordina, lanza como máximo 4 o 5 subagentes a la vez para no saturar las APIs de Wikimedia, y hace las cargas.
- **Revisión.** Lo que devuelven los subagentes no se da por bueno: la revisión cruzada y la pasada final son las que aprueban.
- **Cargas desde una copia limpia.** Mientras unas décadas están a medias, sus hechos ya existentes quedan pendientes (se les ha cambiado la imagen o el `alt`), y la carga en dev y prod exige al menos un hecho revisado en cada año de 1800 a 2026: cargar desde la carpeta de trabajo fallaría. Por eso solo se hace commit de las décadas ya aprobadas, y las cargas se hacen con `--dir` sobre un `git worktree` del último commit del contenido, que es justo el estado publicable.
- **Imágenes cambiadas.** Una imagen cambiada en un hecho ya aprobado lo deja pendiente. Por eso la aprobación se hace antes de cada carga, y ninguna carga en dev o prod retira un hecho por estar pendiente. La carga lo indica con "se retiran de …", y se trata como un error del proceso.

### 6. Orden de las tandas

1990–1999 va primero como piloto, porque es una década fácil de documentar y en ella está el caso del AVE. Después van las décadas de 1950 a 2020, luego 1900–1949 y por último 1800–1899, que son las más difíciles de llenar con 4 hechos hispanos positivos. Si en algún año del siglo XIX no se llega a 4 hechos hispanos con fuente fiable, se acepta el aviso antes que meter un hecho dudoso, y se apunta en el resumen final.

## Risks / Trade-offs

- **[Riesgo] Datos falsos o con el año mal.** → Cada hecho se contrasta con su artículo. La revisión cruzada la hace otro agente, y en caso de duda se descarta el hecho en lugar de suavizarlo.
- **[Riesgo] Imágenes que no corresponden** (el problema de partida). → Se mira cada miniatura con la regla de la spec. Ante la duda, se pone la ilustración.
- **[Riesgo] Límites o bloqueos de las APIs de Wikimedia.** → Caché local, User-Agent identificable y pocos subagentes a la vez.
- **[Riesgo] Una carga retira hechos ya aprobados porque se cambió su imagen.** → Se aprueba antes de cargar, y el aviso "se retiran" de la carga se trata como un error.
- **[Riesgo] Peso de las imágenes en Storage.** Son unas 2.300 imágenes WebP de hasta 960 px, entre 150 y 250 MB en total. → Cabe en el plan, y las cargas repetidas no vuelven a subir nada.
- **[Trade-off] La aprobación es del agente, no de una persona.** Lo ha decidido el usuario. La hoja de revisión sigue disponible para revisar cualquier década a mano, y una corrección humana vuelve a pasar por la huella.

## Migration Plan

1. Hacer las herramientas y el cambio del aviso, con sus tests.
2. Hacer el piloto 1990–1999: cargarlo en dev y comprobarlo en el navegador.
3. Hacer las tandas restantes. Cada una se carga en dev y se hace commit en el repositorio del contenido.
4. Hacer la pasada final y cargar en prod con `--confirm-prod`.

Vuelta atrás: el repositorio del contenido tiene un commit por tanda. Volver a un commit anterior y repetir la carga deja prod como estaba, porque la carga retira lo que ya no está. Las partidas cuyo hecho desaparezca reciben otro.
