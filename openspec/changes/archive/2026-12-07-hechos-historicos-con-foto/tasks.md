# Tasks

## 1. Base de datos

- [x] 1.1 Crear con `pnpm exec supabase migration new hechos_del_ano` una migración con fecha posterior a `20261205100000`. Debe crear:
  - `private.min_year()`, que devuelve 1800 (design, decisión 5);
  - `public.year_facts` con las columnas de la decisión 2, `check (year between 1800 and 2026)`, un índice por `year`, la RLS activada y `revoke all ... from anon, authenticated`;
  - `plays.fact_id text references public.year_facts(id) on delete set null`;
  - el bucket público `year-facts` en `storage.buckets`, sin políticas de escritura para `anon` ni `authenticated`.

  Verificar que `pnpm db:reset` aplica todas las migraciones sin errores.
- [x] 1.2 En la misma migración, crear `public.content_upsert_year_facts(p_year smallint, p_facts jsonb)` (decisión 2). En una transacción, hace *upsert* de los hechos del año y borra los que ya no vienen. Se concede solo a `service_role`. Se verifica con 1.5.
- [x] 1.3 En la misma migración, `create or replace` de `public.get_day_results`, partiendo de la última versión (decisión 4). Con la partida completada y `fact_id` null o de otro año:
  - calcula el destino con `greatest(private.min_year(), año del reto − total_points)`;
  - elige un hecho al azar de ese año y lo guarda en `plays.fact_id`.

  Añade `fact` a la respuesta, sin autor ni licencia, o `null` si la partida no está completada o el año no tiene hechos. Repetir los `revoke`/`grant`. Se verifica con 1.5.
- [x] 1.4 En la misma migración, crear `public.content_image_credits(p_decade smallint)` (decisión 6): hechos con imagen de la década, ordenados por año y con autor, licencia, URL de la licencia y página de origen. Solo para `service_role`; se revoca a `public`, `anon` y `authenticated`. El bucket admite también `application/json` para los ficheros de créditos. Se verifica con 1.5.
- [x] 1.5 Añadir `supabase/tests/year_facts_test.sql` y ampliar los tests existentes. Verificar que `pnpm db:test` pasa entero:
  - `year_facts_test.sql`:
    - `private.min_year()` vale 1800;
    - una partida completada con 40 puntos en 2026 recibe un hecho de 1986, y una de 250 puntos uno de 1800;
    - dos llamadas seguidas a `get_day_results` devuelven el mismo hecho;
    - tras insertar más hechos de ese año sigue siendo el mismo;
    - tras borrar el hecho asociado se elige otro del mismo año, que luego queda fijo;
    - una partida sin completar devuelve `fact = null`;
    - un año sin hechos devuelve `fact = null`;
    - `fact` no incluye autor ni licencia;
    - `content_image_credits(1980)` solo devuelve hechos con imagen de 1980–1989, y ni `anon` ni `authenticated` pueden ejecutarla;
    - `content_upsert_year_facts` es idempotente y borra los hechos que faltan.
  - `api_surface_test.sql`, `rls_test.sql` y `schema_test.sql`:
    - `service_role` puede ejecutar `content_image_credits` y `authenticated` no;
    - `authenticated` no puede ejecutar `content_upsert_year_facts`;
    - `anon` no puede ejecutar ninguna de las dos;
    - `year_facts` tiene la RLS activada y nadie tiene privilegios sobre ella;
    - `authenticated` no puede subir objetos al bucket `year-facts`.
- [x] 1.6 Aplicar la migración en Supabase dev y regenerar los tipos con `pnpm db:types`. Verificar que `src/api/database.types.ts` incluye `content_image_credits` y que `pnpm typecheck` pasa.

## 2. Herramientas de contenido

- [x] 2.1 Crear `scripts/facts/schema.ts` con el esquema `zod` de `years/AAAA.json` (decisión 1) y la función de huella de revisión. Debe comprobar:
  - las reglas de los requisitos "Rango de años de los hechos", "Datos de cada hecho" y "Licencias de las imágenes" del spec `year-facts`;
  - con el contenido completo, que cada año de 1800 a 2026 tenga al menos un hecho revisado.

  Avisos, sin fallar: palabras de riesgo, prioridad hispana (menos de un tercio en años con 10 o más hechos) y años por debajo de 20 hechos. Añadir `scripts/facts/schema.test.ts` con todos los escenarios de esos requisitos y verificar que `pnpm test scripts/facts` pasa.
- [x] 2.2 Crear `scripts/facts/load.ts`, que lee `years/` del repositorio privado con la misma resolución de carpeta que `scripts/content/load.ts` (`--dir`, variable `BN_FACTS_DIR` o la carpeta `years/` junto a este repositorio). Crear el comando `pnpm content:facts:check`, que valida e imprime errores y avisos. Añadir tests con una carpeta temporal y verificar que `pnpm test scripts/facts` pasa.
- [x] 2.3 Antes de programar cada fuente, comprobar sus condiciones de uso y sus límites, y apuntarlo en el comentario de cabecera de cada módulo. Después, crear `scripts/facts/sources/` con un módulo por fuente y la misma interfaz `find(fact) → Candidate | null` (decisión 7): `wikidata`, `commons` y `openverse`. Europeana queda fuera: pide clave y su documentación respondía 403 el 2026-12-06, así que no se han podido comprobar sus condiciones (design, decisión 7: una fuente que no se puede usar se quita). Añadir `scripts/facts/licenses.ts`, que normaliza las licencias a PD, CC0, CC BY y CC BY-SA y descarta NC, ND y las desconocidas. Añadir tests con respuestas grabadas de cada API, sin red:
  - CC BY-NC 2.0 se descarta;
  - CC BY-SA 3.0 de Wikidata queda como candidata con autor y página de origen;
  - una candidata incluida en `rejected_images` se salta.

  Verificar que `pnpm test scripts/facts` pasa.
- [x] 2.4 Crear el comando `pnpm content:facts:images --from AAAA --to AAAA`, que recorre la cascada para los hechos sin imagen. Debe:
  - hacer las peticiones en serie, con caché en `.cache/` del repositorio privado (añadida a su `.gitignore`) y con el `User-Agent` de `BN_FACTS_USER_AGENT`;
  - escribir la candidata y un texto alternativo propuesto en el fichero del año;
  - imprimir un resumen por fuente y el número de hechos que se quedan en "Ilustración".

  Añadir un test con fuentes falsas que compruebe el orden de la cascada y el paso a "Ilustración" si ninguna fuente devuelve nada. Verificar que `pnpm test scripts/facts` pasa.
- [x] 2.5 Crear el comando `pnpm content:facts:review --from AAAA --to AAAA` (decisión 8): un servidor HTTP local con la hoja de revisión y las acciones Aprobar, Rechazar imagen, Rechazar hecho y editar el texto alternativo, que escriben en el fichero del año. Añadir tests de las acciones sobre una carpeta temporal:
  - aprobar escribe la huella;
  - rechazar la imagen la pasa a `rejected_images` y deja el hecho pendiente;
  - cambiar el texto de un hecho aprobado lo devuelve a pendiente.

  Verificar que `pnpm test scripts/facts` pasa.
- [x] 2.6 Añadir `sharp` como dependencia de desarrollo (comprobar su API con Context7) y crear `scripts/facts/image.ts` (decisión 3): reduce a un máximo de 960 × 960 conservando la proporción, sin recortar, convierte a WebP con calidad ~75 y devuelve la ruta `AAAA/<id>-<hash8>.webp`, el ancho y el alto. Añadir un test con una imagen generada de 3000 × 1500 → 960 × 480 y la misma ruta en dos ejecuciones. Verificar que `pnpm test scripts/facts` pasa.
- [x] 2.7 Crear el comando `pnpm content:facts:push --env local|dev|prod [--from --to]` (decisión 9), reutilizando las credenciales y la protección `--confirm-prod` de `scripts/content/push.ts`. Debe:
  - validar todo y no publicar nada si hay errores;
  - publicar solo los hechos revisados y listar los pendientes;
  - subir solo las imágenes que no existen;
  - llamar a `content_upsert_year_facts`;
  - borrar las imágenes huérfanas de cada año;
  - publicar `credits/<década>.json` de cada década tocada, solo si ha cambiado.

  Añadir tests con un cliente falso: contenido no válido no publica nada y una segunda carga no sube ninguna imagen. Verificar que `pnpm test scripts/facts` pasa y que dos ejecuciones seguidas con `--env local` (con `pnpm db:start`) dicen "0 imágenes subidas" la segunda vez.
- [x] 2.8 Documentar en la sección de contenido de `README.md` la carpeta `years/`, el formato de los hechos, los cuatro comandos `content:facts:*`, las variables `BN_FACTS_USER_AGENT` y `BN_EUROPEANA_KEY` y el flujo de una tanda (investigar → imágenes → revisión → carga). Verificar que `pnpm format:check` pasa.

## 3. Viaje hasta 1800 y tema "Siglo XIX"

- [x] 3.1 Cambiar `MIN_YEAR` a 1800 en `src/domain/yearTravel.ts`, con un comentario que apunte a `private.min_year()`. Renombrar la época `'1850-1899'` a `'1800-1899'` en `src/domain/eras.ts` y en los selectores `[data-era]` de `src/index.css`, y hacer que `eraName` devuelva "Siglo XIX" (decisiones 5 y 11). Actualizar los tests:
  - `yearTravel.test.ts`: 250 puntos en 2026 → 1800 con límite, y 200 puntos → 1826 sin límite;
  - `eras.test.ts`: 1812 → `'1800-1899'` y "Siglo XIX";
  - `shareText.test.ts`, `TravelAnimation.test.tsx` y `ResultsPage.test.tsx`: el límite pasa a 1800.

  Verificar que `pnpm test src/domain src/game` pasa.

## 4. Pantalla final y créditos

- [x] 4.1 Añadir `fact` (`YearFact | null`) a `DayResults` en `src/game/types.ts` y `getImageCredits(decade)` a `GameApi` y a `src/game/gameApi.ts`. Añadir a `gameApi.test.ts` que `getImageCredits` lee `credits/<década>.json` del bucket público sin RPC, y que una década sin fichero devuelve una lista vacía. Verificar que `pnpm test src/game` pasa.
- [x] 4.2 Crear las 7 ilustraciones SVG en línea, una por categoría (decisión 10), en `src/game/FactIllustration.tsx`. Deben usar las variables de color del tema, tener el nombre accesible "Ilustración: <categoría>" y no cargar ningún recurso externo. Añadir un test que renderiza cada categoría y comprueba su nombre accesible y que no hay ningún `href` o `src` externo. Verificar que `pnpm test src/game` pasa.
- [x] 4.3 Crear `src/game/YearFact.tsx` y usarlo en `ResultsPage` en lugar de la lista de curiosidades:
  - título "Qué pasaba en AAAA";
  - imagen con `aspect-ratio` de `width/height`, `alt`, `loading="lazy"` y URL de `getPublicUrl`;
  - si la imagen falla (`onError`) o no hay imagen, la ilustración de la categoría;
  - el texto y "Más información" con `target="_blank"` y `rel="noreferrer"`;
  - nunca el autor ni la licencia.

  Si `fact` es null, el recuadro no aparece. Borrar `src/content/years.ts`, `years.json` y `years.test.ts`. Añadir tests en `ResultsPage.test.tsx` para los escenarios de "Hecho del año", "Ilustración cuando no hay imagen" e "Imagen accesible y sin saltos" (que el hueco tenga `aspect-ratio` y que un error de carga muestre la ilustración). Verificar que `pnpm test src` pasa.
- [x] 4.4 Crear `src/pages/CreditsPage.tsx` en la ruta `/creditos` (decisión 6):
  - título "Créditos";
  - selector de décadas de 1800 a 2020 que empieza en la más reciente;
  - por cada imagen, año, texto, autor (o "Dominio público"), licencia enlazada a su texto y "Ver original";
  - indicador de carga y error con "Reintentar", como el resto de páginas.

  Añadir "Créditos" a `FOOTER_LINKS` en `src/layout/Layout.tsx`. Añadir `CreditsPage.test.tsx` con los escenarios de "Créditos de las imágenes" y ampliar el test del pie. Verificar que `pnpm test src` pasa.
- [x] 4.5 Añadir `https://smoujflatfseziqygvex.supabase.co` y `https://rpgbezszwcavivasyhui.supabase.co` a `img-src` en `vercel.json`, y que `scripts/security-headers.test.ts` compruebe que `img-src` incluye los dos proyectos y nada más externo. Verificar que `pnpm test scripts` pasa.
- [x] 4.6 Actualizar `PRODUCT.md`:
  - en "Viaje", el límite de 1800 y el tema "Siglo XIX";
  - en "Positioning" y "Evidence on Hand", el hecho con foto en lugar de las curiosidades y `years/` en el repositorio privado;
  - en "Brand Commitments", la página de créditos.

  Revisar `src/content/privacy.ts`: Supabase ya figura como encargado, así que solo hay que añadir algo si la política enumera los servicios de Supabase. Verificar que `pnpm format:check` pasa.

## 5. Contenido de la fase 0

- [x] 5.1 Pasar las curiosidades de `years.json` (1850–2026) a `years/AAAA.json` en el repositorio privado, antes de borrarlo en 4.3. Por cada una:
  - descartar las negativas (guerras, pronunciamientos, política, muertes);
  - asignar categoría y ámbito;
  - sustituir el enlace genérico del año por el artículo concreto del tema;
  - poner el `wikidata` del tema.

  Listar en el informe de la tarea las descartadas y el motivo. Verificar que `pnpm content:facts:check` no da errores de formato.
- [x] 5.2 Investigar con búsqueda web 2 o 3 hechos positivos por cada año de 1800 a 1849, cada uno con su artículo concreto y su `wikidata`, y completar con hechos nuevos los años de 1850 a 2026 que se hayan quedado sin ninguno tras 5.1. Verificar que `pnpm content:facts:check` no da errores de formato y que ningún año de 1800 a 2026 queda sin hechos.
- [x] 5.3 Ejecutar `pnpm content:facts:images --from 1800 --to 2026`. Verificar que todos los hechos tienen candidata o "Ilustración", e incluir en el informe el resumen por fuente.
- [x] 5.4 Revisar a fondo todos los hechos y sus imágenes (texto, foto, licencia y texto alternativo en español), cambiar las imágenes que no corresponden y llevar al usuario solo los hechos dudosos. La hoja de revisión (`pnpm content:facts:review`) sigue disponible por rangos para revisiones posteriores. Verificar que `pnpm content:facts:check` no da errores, también el de "cada año con al menos un hecho revisado".
- [x] 5.5 Cargar la fase 0 con `pnpm content:facts:push --env dev`. Verificar que la salida indica 0 hechos pendientes y 227 años publicados, y que una segunda ejecución sube 0 imágenes.

## 6. Comprobación de extremo a extremo

- [x] 6.1 Añadir a `e2e/` un fixture de hechos para el año al que llega la partida de `e2e/day.spec.ts`: un hecho con imagen y otro sin imagen. Cargarlo en Supabase local en `e2e/global-setup.ts`. Añadir a `e2e/day.spec.ts` un caso:
  - terminar el reto y viajar → se ve "Qué pasaba en <año>" con una imagen o la ilustración y "Más información";
  - recargar `/resultados` → se ve el mismo texto;
  - pulsar "Créditos" en el pie → la ruta es `/creditos` y, al elegir la década del hecho, se ve el crédito del hecho con imagen.

  Verificar que `pnpm test:e2e` pasa con `pnpm db:start` y `pnpm db:reset`.
- [x] 6.2 Comprobación en el navegador con playwright-cli (skill verificar-en-navegador) contra `pnpm build && pnpm preview`, que aplica la CSP de `vercel.json`, y Supabase dev, como jugador anónimo:
  - jugar el reto del día y pulsar "Viajar" → en `/resultados` se ve "Qué pasaba en <año de destino>", una imagen cuyo `src` empieza por `https://smoujflatfseziqygvex.supabase.co/storage/` (o la ilustración) y el enlace "Más información" con `target="_blank"`;
  - recargar → el texto del hecho es el mismo;
  - la consola no muestra ninguna violación de la CSP;
  - abrir `/creditos` → se ve el encabezado "Créditos" y el selector de décadas.

  El caso del hecho retirado y el de los hechos nuevos del mismo año dependen del contenido del servidor y se verifican con pgTAP en 1.5.
- [x] 6.3 Verificar que `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm db:test` pasan.

## Workflow follow-up

- Despliegue a producción en el orden del Migration Plan del design: migración, `content:facts:push --env prod --confirm-prod` con el visto bueno del usuario y frontend.
- Tandas de contenido siguientes, cada una con su revisión y su carga: 1950–1999, 2000–2026, 1900–1949, 1850–1899 y 1800–1849, hasta unos 20 hechos por año.
- Archivar el cambio cuando se cumplan los requisitos de revisión del proyecto.
