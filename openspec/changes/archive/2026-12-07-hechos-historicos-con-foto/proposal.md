# Proposal

## Why

La pantalla final enseña 1 o 2 curiosidades de texto por año. Algunas son negativas, como un pronunciamiento militar en 1854 o la guerra de África en 1860, y siempre son las mismas, así que caer otra vez en el mismo año no trae nada nuevo. Queremos que el viaje termine con una sorpresa visual: un hecho histórico positivo del año de destino, con una foto real, elegido entre unos 20 por año. Además, ampliamos el viaje hasta 1800.

## What Changes

- **Hecho del año con foto.** La pantalla final muestra un solo hecho histórico del año de destino, elegido al azar entre los publicados para ese año. Lleva una imagen y un enlace "Más información" al artículo concreto del tema. El hecho queda guardado con la partida, así que el jugador ve el mismo aunque recargue.
- **BREAKING (pantalla final):** se retira la lista "Qué pasaba en…" con 1 a 3 curiosidades de texto y desaparece `src/content/years.json` del bundle.
- **Hechos e imágenes en Supabase.** Los hechos van a una tabla nueva y las imágenes, ya convertidas a WebP, a un bucket público de Storage. La CSP pasa a permitir imágenes de los proyectos de Supabase del juego.
- **Reglas editoriales de los hechos:**
  - solo hechos positivos, sin guerras, muertes, catástrofes, crímenes, epidemias ni política partidista;
  - objetivo de unos 20 por año de 1800 a 2026;
  - prioridad orientativa a España y Latinoamérica;
  - cada hecho lleva su fuente y pasa una revisión humana antes de publicarse.
- **Imágenes en cascada.** Primero la imagen del tema en Wikidata, después Wikimedia Commons (el tema o algo relacionado), después otros archivos con licencia abierta y, si no hay nada, una ilustración propia por categoría con los colores de la época. Solo se aceptan dominio público, CC0, CC BY y CC BY-SA. Las imágenes se redimensionan sin recortarlas.
- **Página de créditos.** La pantalla final no muestra el autor de la foto. La nueva página `/creditos`, enlazada desde el pie, lista el autor, la licencia y el origen de cada imagen, agrupados por década.
- **BREAKING (viaje):** el año mínimo baja de 1850 a 1800. Un solo tema visual, "Siglo XIX", cubre de 1800 a 1899.
- **Herramientas de contenido:** validación de los hechos, búsqueda de imágenes en cascada, una hoja de revisión local por tanda y una carga a Supabase (filas e imágenes) parecida a `content:push`.
- **Fase 0 del contenido:**
  - las curiosidades actuales, filtradas con el criterio positivo, pasan a ser hechos con imagen;
  - se añaden 2 o 3 hechos para cada año de 1800 a 1849, así ningún año del rango se queda sin hecho;
  - las tandas siguientes, hasta 20 hechos por año, quedan fuera de este cambio (ver Impact).

## Capabilities

### New Capabilities

- `year-facts`: los hechos históricos por año. Cubre las reglas editoriales (positivos, fuente, rango y objetivo por año), la obtención y las licencias de las imágenes, la revisión antes de publicar, la carga y la página de créditos.

### Modified Capabilities

- `time-travel-results`:
  - "Límite inferior de año" pasa de 1850 a 1800;
  - "Estética de época" une 1800–1899 en un tema "Siglo XIX";
  - se retira "Curiosidades del año";
  - se añade "Hecho del año", un hecho con imagen, fijo por partida.
- `platform-security`:
  - "Funciones permitidas con sesión" no añade ninguna función: la de créditos es solo para la carga;
  - "Cabeceras de seguridad HTTP" permite imágenes de los proyectos de Supabase del juego.

## Impact

- **Base de datos (Supabase):**
  - migración nueva con la tabla `year_facts`, la columna `plays.fact_id`, el bucket público `year-facts` y la función de carga para el rol de servicio;
  - `get_day_results` devuelve el hecho de la partida y lo elige la primera vez;
  - función nueva `content_image_credits`, solo para el rol de servicio: la carga publica sus resultados en `credits/<década>.json` del bucket;
  - año mínimo de 1800 en SQL;
  - tests pgTAP y `api_surface_test` actualizados;
  - se regenera `database.types.ts`.
- **Frontend:**
  - `ResultsPage` muestra el hecho con su imagen y, si no hay imagen, la ilustración propia;
  - página nueva `/creditos` y enlace en el pie;
  - `MIN_YEAR` pasa a 1800;
  - `eras.ts` y `index.css` pasan al tema "Siglo XIX";
  - se borran `src/content/years.*`;
  - se actualizan los tests de resultados, eras, viaje, texto para compartir y animación.
- **Despliegue:** `vercel.json` añade los dominios de Supabase a `img-src`.
- **Scripts:** comandos nuevos en `scripts/facts/` para validar, buscar imágenes, revisar y cargar. Se añade una dependencia de desarrollo para convertir imágenes a WebP.
- **Contenido** (repositorio privado `backtonostalgia-contenido`): carpeta nueva `years/` con un fichero por año.
- **Documentación:** `PRODUCT.md` (límite de 1800, hecho con foto, créditos) y la política de privacidad si cambia algún encargado.
- **Fuera de este cambio:** las tandas de contenido hasta 20 hechos por año, en este orden: 1950–1999, 2000–2026, 1900–1949, 1850–1899 y 1800–1849. Cada tanda se revisa y se carga por separado con las herramientas de este cambio.
