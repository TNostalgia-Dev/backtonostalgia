# Design

## Context

- **Curiosidades actuales.** Están en `src/content/years.json` (1850–2026, 1 o 2 por año) y van en el bundle. `ResultsPage` las muestra todas con `curiositiesFor(year)`.
- **Año de destino.** Lo calcula el cliente con `travelInTime` (`src/domain/yearTravel.ts`, `MIN_YEAR = 1850`). El servidor solo guarda `plays.total_points`.
- **Acceso a la API.** Toda pasa por funciones RPC `security definer`. Las tablas tienen RLS y no conceden nada a `anon` ni a `authenticated`, y `supabase/tests/api_surface_test.sql` vigila esa superficie.
- **Contenido.** El de los días vive en el repositorio privado `backtonostalgia-contenido`. `scripts/content/push.ts` lo carga con la clave secreta, desde la máquina de un desarrollador, con `--env local|dev|prod`.
- **CSP.** `vercel.json` solo permite `img-src 'self' data:`, y `scripts/security-headers.ts` la comprueba.
- **Plan de Supabase.** Las transformaciones de imagen al vuelo son solo del plan Pro, así que las imágenes tienen que subirse ya en su tamaño final.

Ver `proposal.md` para el porqué y los specs `year-facts`, `time-travel-results` y `platform-security` para los requisitos.

## Goals / Non-Goals

**Goals:**
- Un flujo de contenido repetible por tandas de años: investigar, buscar imagen, revisar y cargar.
- Que la pantalla final pida el hecho en la misma llamada que ya hace (`get_day_results`), sin peticiones extra salvo la imagen.
- Que las imágenes se sirvan desde Supabase con caché larga y sin depender de terceros.

**Non-Goals:**
- Las tandas de contenido hasta 20 hechos por año (fases 1 a 5).
- Generar ilustraciones con IA.
- Un panel de administración: la revisión es una herramienta local de desarrollo.
- Mostrar el hecho en el texto para compartir.

## Decisions

### 1. Formato del contenido: un fichero por año en el repositorio privado

`backtonostalgia-contenido/years/AAAA.json`, junto a `days/`. Los hechos no son secretos, pero así todo el contenido sigue el mismo flujo y no engorda este repositorio.

```json
{
  "year": 1934,
  "facts": [
    {
      "id": "1934-03",
      "text": "…",
      "category": "musica",
      "scope": "espana",
      "more_info": "https://es.wikipedia.org/wiki/…",
      "wikidata": "Q…",
      "related": ["Q…"],
      "image": {
        "source": "wikidata | commons | openverse | …",
        "page_url": "https://commons.wikimedia.org/wiki/File:…",
        "download_url": "https://upload.wikimedia.org/…",
        "author": "…",
        "license": "CC BY-SA 4.0",
        "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "alt": "…"
      },
      "rejected_images": ["https://commons.wikimedia.org/wiki/File:…"],
      "reviewed": "sha256 de text + more_info + image"
    }
  ]
}
```

- **`id` estable.** Liga el hecho de la base de datos y el que ya está asociado a partidas.
- **Ilustración.** `image: null` significa que el hecho se muestra con la ilustración propia.
- **`wikidata` y `related`.** Son opcionales y alimentan la cascada.
- **Revisión por huella (`reviewed`).** Si cambian el texto, el enlace o la imagen, la huella deja de coincidir y el hecho vuelve a quedar pendiente sin que nadie tenga que acordarse de desmarcarlo.
- **Validación con `zod`.** La hace `scripts/facts/schema.ts`, igual que `scripts/content/schema.ts`. Además de los errores, da avisos:
  - palabras de riesgo para el criterio positivo;
  - pocos hechos hispanos;
  - años por debajo del objetivo de 20.

Alternativa descartada: dejar los hechos en este repositorio como ahora. Se mezclaría contenido editorial con el código, y la caché de la búsqueda acabaría también aquí.

### 2. Hechos en Postgres e imágenes en un bucket público

- **Tabla `public.year_facts`.** Columnas:
  - `id text primary key`;
  - `year smallint check (year between 1800 and 2026)`;
  - `text`, `category`, `scope`, `more_info`;
  - `image_path`, `image_width`, `image_height`, `image_alt`;
  - `image_author`, `image_license`, `image_license_url`, `image_page_url`.

  Lleva RLS, sin ningún permiso para `anon` ni `authenticated`, y un índice por `year`.
- **Bucket `year-facts`.** Es público de lectura y se crea en la migración. Solo la clave secreta escribe en él.
- **Ruta de cada imagen:** `AAAA/<id>-<hash8>.webp`. El hash del fichero hace la ruta inmutable, así que se sirve con caché larga, una carga repetida no vuelve a subir nada (spec "Carga de los hechos") y cambiar la imagen genera una ruta nueva.
- **Carga en base de datos.** La función `public.content_upsert_year_facts(p_year smallint, p_facts jsonb)` está concedida solo a `service_role`. En una transacción por año, hace *upsert* de los hechos revisados y borra los que ya no están.

Alternativa descartada: guardar las imágenes en `bytea`. Hincha la base de datos y las copias, y la API las serviría en base64 y sin CDN. Tampoco van en `public/` de este repositorio: serían unos 300 MB al final de todas las fases.

### 3. Imagen preparada en local: máximo 960 px de ancho y WebP

El script de carga descarga el original, lo reduce a un máximo de 960 px de ancho y 960 px de alto conservando la proporción, sin recortar, y lo convierte a WebP con calidad ~75. Guarda `image_width` e `image_height` para que el cliente reserve el hueco con `aspect-ratio`.

- **Librería:** `sharp` como dependencia de desarrollo. Comprobar su API con Context7 al implementarlo.

Alternativa descartada: las transformaciones de Supabase, que son solo del plan Pro.

### 4. El hecho se elige al azar una vez y se guarda en la partida

- **Columna nueva:** `plays.fact_id text references public.year_facts(id) on delete set null`.
- **Elección en `get_day_results`.** Cuando la partida está completada y `fact_id` es null, o apunta a un hecho de otro año, `get_day_results` calcula el año de destino en SQL: `greatest(private.min_year(), año del reto − total_points)`. Después elige `order by random() limit 1` entre los hechos de ese año y lo guarda. `get_day_results` ya escribe (llama a `private.refresh_play`), así que no cambia su naturaleza.
- **Respuesta.** `get_day_results` añade `fact`, que es null si la partida no está completada o si el año no tiene hechos:

  ```json
  {
    "id": "1934-03",
    "year": 1934,
    "text": "…",
    "category": "musica",
    "more_info": "…",
    "image": { "path": "1934/1934-03-a1b2c3d4.webp", "width": 960, "height": 640, "alt": "…" }
  }
  ```

  `image` es null cuando el hecho se muestra con ilustración. El autor y la licencia no se envían aquí.
- **URL de la imagen.** El cliente la construye con `client.storage.from('year-facts').getPublicUrl(path)`, sin ninguna petición extra.
- **Partidas antiguas.** Las completadas antes del cambio reciben su hecho la primera vez que se abren.
- **Hecho retirado.** Si se retira el hecho asociado, `on delete set null` hace que se elija otro en la siguiente lectura (spec "Hecho fijo por partida").

Alternativas descartadas:
- **Elegir con una semilla de jugador y día, sin guardar nada.** Al publicarse hechos nuevos del año cambiaría el total de hechos, y con él el elegido, así que no cumple "aunque se publiquen hechos nuevos".
- **Elegir en el cliente.** Habría que enviar todos los hechos del año o hacer una llamada más, y al recargar saldría otro hecho salvo que se guardara en `localStorage`, que no sirve entre dispositivos.

### 5. Año mínimo en dos sitios, vigilado por tests

`MIN_YEAR = 1800` en `src/domain/yearTravel.ts` y `private.min_year()` en SQL. Un test pgTAP comprueba que `private.min_year()` vale 1800 y un test de Vitest que `MIN_YEAR` vale 1800, los dos con un comentario que apunta al otro. El cliente sigue calculando el año que muestra. El hecho trae su `year`, así que un desajuste se vería en los tests de `ResultsPage`.

Alternativa descartada: que el servidor devuelva el año de destino y el cliente deje de calcularlo. Cambiaría la animación de viaje y `get_my_stats` sin ganar nada en este cambio.

### 6. Créditos por década en ficheros públicos (`credits/<década>.json`)

- **Función.** `content_image_credits(p_decade smallint)` devuelve, ordenados por año, los hechos con imagen de esa década: año, texto, autor, licencia, URL de la licencia y página de origen. Solo la ejecuta el rol de servicio.
- **Fichero público.** `content:facts:push`, tras cargar los hechos, llama a la función para cada década tocada y sube el resultado a `credits/<década>.json` del bucket `year-facts` (que admite `application/json`, con caché de 5 minutos), solo si ha cambiado. `/creditos` lo lee por URL, sin RPC. Si una década aún no tiene fichero, la página la muestra vacía.
- **Por qué no una RPC.** La identidad anónima se crea al empezar a jugar (lo dice la política de privacidad), así que quien abre `/creditos` sin haber jugado no tiene sesión, y la spec platform-security prohíbe que `anon` ejecute funciones. Se descartaron abrir la función a `anon` (primera excepción a esa regla) y crear la identidad al abrir la página (un usuario por visitante y cambiar la política).
- **Página `/creditos`.** Tiene un selector de décadas de 1800 a 2020 que empieza en la más reciente y una lista con los créditos de la década elegida. Pedirlos por década evita descargar cientos de KB de golpe cuando haya ~4.500 hechos.
- **Pie de página.** Se añade "Créditos" a `FOOTER_LINKS` en `src/layout/Layout.tsx`.

### 7. Cascada de búsqueda: `content:facts:images`

Para cada hecho sin imagen, de un rango de años, el script prueba las fuentes en orden y se detiene en la primera candidata válida que no esté en `rejected_images`:

1. **Wikidata.** La propiedad imagen (P18) de `wikidata`.
2. **Commons.**
   - las imágenes de la categoría de Commons del tema (P373);
   - después, la P18 y la categoría de cada entidad de `related`.
3. **Archivos abiertos:**
   - Openverse, filtrando por licencias `cc0`, `pdm`, `by` y `by-sa` y descartando las fotos alojadas en Flickr, que rechaza las descargas de los scripts (403);
   - Europeana, si hay clave de API en `BN_EUROPEANA_KEY`.

En todas las fuentes, la licencia y el autor se leen de los metadatos del fichero (en Commons, `imageinfo` con `extmetadata`) y se normalizan a las cuatro licencias admitidas. Lo demás se descarta.

- **Fuentes intercambiables.** Cada fuente es un módulo con la misma interfaz (`find(fact) → Candidate | null`). Si al implementar una no se puede usar por sus condiciones de uso o porque pide una clave, se quita sin tocar el resto. Las condiciones de cada API se comprueban antes de usarla.
- **Buenas prácticas con las APIs.** Las peticiones van una a una, con caché en `backtonostalgia-contenido/.cache/` (ignorada por git) y con un `User-Agent` genérico del proyecto, que se configura con `BN_FACTS_USER_AGENT`.
- **Texto alternativo.** El script propone uno a partir del título o la descripción del fichero, y la revisión lo corrige.

### 8. Hoja de revisión: `content:facts:review --from AAAA --to AAAA`

- **Servidor local.** Un servidor HTTP de Node en `localhost` sirve una página con los hechos del rango:
  - texto, enlace, imagen candidata o "Ilustración";
  - licencia, autor y texto alternativo;
  - avisos de validación.
- **Acciones de la revisión.** Cada hecho tiene tres:
  - **Aprobar:** escribe la huella en `reviewed`;
  - **Rechazar imagen:** pasa la URL a `rejected_images` y deja `image: null` y el hecho pendiente;
  - **Rechazar hecho:** lo marca para borrarlo del fichero.

  También se puede editar el texto alternativo.
- **Imágenes de la hoja.** La hoja carga las imágenes desde sus fuentes originales. Es una herramienta de desarrollo, fuera de la web del juego y de su CSP.

Alternativa descartada: un HTML estático que exporta las decisiones a un fichero aparte. Es un paso manual más y se presta a errores.

### 9. Carga: `content:facts:push --env local|dev|prod [--from --to]`

Reutiliza las credenciales y las comprobaciones de `scripts/content/push.ts` (`--confirm-prod`, nunca en CI). Para cada año del rango hace esto:

1. Valida todo el contenido. Si hay errores, no publica nada.
2. Prepara las imágenes de los hechos revisados (decisión 3) y sube las que no existen en el bucket.
3. Llama a `content_upsert_year_facts`.
4. Borra del bucket las imágenes de ese año que ya no usa ningún hecho.
5. Al final, publica los créditos de cada década tocada (decisión 6).

Los hechos sin revisar se listan y no se publican.

### 10. Pantalla final e ilustraciones

- **Recuadro "Qué pasaba en".** `ResultsPage` sustituye la lista de curiosidades por un recuadro `CrtFrame` con:
  - la imagen, con `aspect-ratio` sacado de `width/height`, `loading="lazy"` y `decoding="async"`;
  - el texto del hecho;
  - el enlace "Más información" (`target="_blank" rel="noreferrer"`).
- **Imagen que no carga.** Si la imagen falla (`onError`), se muestra la ilustración.
- **Ilustraciones.** Son 7 componentes SVG en línea, uno por categoría. Usan las variables de color del tema activo (`data-era`), así que una sola ilustración por categoría sirve para todas las épocas. Su texto alternativo es "Ilustración: música" y similares.
- **Lo que se borra.** `src/content/years.ts`, `years.json` y su test.

### 11. Tema "Siglo XIX"

La época `'1850-1899'` pasa a `'1800-1899'` en `eras.ts` y en los selectores `[data-era]` de `index.css`, y `eraName` devuelve "Siglo XIX". `eraForYear` limita los años a `MIN_YEAR`, así que todo lo anterior a 1900 cae en este tema.

### 12. Fase 0 del contenido

- **Curiosidades actuales.** Se migran las de `years.json` que cumplen el criterio positivo y se descartan las de guerras, pronunciamientos y política.
- **1800–1849.** Se investigan 2 o 3 hechos por año, unos 125.
- **Imágenes y revisión.** Se lanza la cascada y se revisa por rangos de 50 años.
- **Carga.** Primero en dev. La validación exige al menos un hecho publicado en cada año de 1800 a 2026 antes de cargar en prod.
- **Investigación.** La hace el agente con búsqueda web, apoyándose en el artículo concreto de cada tema, que además es el enlace "Más información". Nada se publica sin aprobarlo en la hoja de revisión.

## Risks / Trade-offs

- [**Hechos con errores o no tan positivos**, porque los redacta una IA] → Revisión humana obligatoria en la hoja, aviso por palabras de riesgo y un artículo concreto como fuente de cada hecho.
- [**Imagen del "mismo tema" que no corresponde al hecho**, sobre todo en los pasos 2 y 3 de la cascada] → La hoja muestra la fuente de cada candidata, se rechaza con un clic y la ilustración queda de reserva.
- [**Licencia mal leída en los metadatos**] → Solo se admiten cuatro licencias normalizadas, y si algo es ambiguo se descarta. La página de origen queda enlazada en `/creditos` para poder corregir.
- [**Desajuste de `MIN_YEAR` entre cliente y servidor**] → Tests en los dos lados con referencias cruzadas (decisión 5).
- [**Cuota de Storage y de tráfico del plan de Supabase**] → La fase 0 son unas 370 imágenes (~30 MB). Antes de cada tanda siguiente se revisa el uso en el panel. Cada jugador descarga una sola imagen de ~80 KB por partida.
- [**Límites o condiciones de uso de las APIs de imágenes**] → Peticiones en serie con caché, fuentes intercambiables (decisión 7) y condiciones comprobadas antes de usar cada fuente.
- [**`get_day_results` gana una escritura más**, la primera vez que se lee una partida completada] → Es una sola fila y solo pasa una vez por partida, sobre la fila que la función ya bloquea.
- [**La caché del service worker** (vite-plugin-pwa)] → Las imágenes son de otro origen y no se precachean. Las rutas inmutables permiten caché HTTP larga en el navegador.

## Migration Plan

1. **Migración en dev:** tabla, bucket, `plays.fact_id`, `private.min_year()`, `content_upsert_year_facts`, `content_image_credits` y la nueva `get_day_results`. Después, regenerar los tipos.
2. **Fase 0 en dev:** cargar el contenido de la fase 0 en dev y comprobar la pantalla final y `/creditos` en el navegador.
3. **Producción, en este orden:**
   1. migración;
   2. `content:facts:push --env prod --confirm-prod`, con el visto bueno del usuario;
   3. despliegue del frontend con la nueva CSP.

   El cliente anterior ignora el campo `fact`, así que el orden no rompe nada.
4. **Vuelta atrás:** se revierte el despliegue del frontend. La tabla, la columna y el bucket pueden quedarse, porque no afectan al cliente anterior.

## Open Questions

- El `User-Agent` exacto para las APIs de Wikimedia y si se incluye un contacto. Es configurable y no cambia el diseño.
- Si Europeana entra en la cascada depende de conseguir la clave. Sin ella, la cascada funciona igual.
