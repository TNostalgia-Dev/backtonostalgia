# Design

## Context

Proyecto nuevo, sin código previo (ver proposal.md - Why). Equipo de 2 personas, sin presupuesto: todo debe caber en los planes gratuitos de Supabase, Vercel y GitHub Actions. El requisito que más condiciona la arquitectura es que la lista de respuestas y sus rarezas nunca llegue al cliente (specs `answer-input` y `rarity-scoring`), y aun así se necesita validar y sugerir respuestas con muy poca latencia durante un minuto de juego.

## Goals / Non-Goals

**Goals:**
- Toda la lógica que decide puntos (tiempo, validación, puntuación) en el servidor; el cliente solo presenta.
- Latencia de validación y sugerencia por debajo de ~200 ms en España.
- Contenido versionado en el repositorio y validado automáticamente antes de publicarse.
- Calidad medible desde el primer commit: formato, lint, tipos, tests y SonarQube.

**Non-Goals:**
- Escalar a cientos de miles de jugadores simultáneos (se revisará con datos reales).
- Panel de administración: el contenido se edita como ficheros.
- Funcionamiento sin conexión durante una partida (la PWA solo cachea la app).

## Decisions

### 1. Lógica de juego en funciones de Postgres (RPC), no en Edge Functions
Todas las operaciones de juego son funciones `SECURITY DEFINER` con `search_path` fijado, llamadas con `supabase.rpc()`: `get_today`, `start_question`, `submit_answer`, `suggest_answer`, `finish_question`, `get_day_results`, `get_my_stats`, `delete_my_account`. Las tablas tienen RLS activado y **ningún** `select` directo sobre `answers` para los roles `anon`/`authenticated`.
- *Por qué*: una sola ida y vuelta a la base de datos, sin arranques en frío, transacciones atómicas para la validación del tiempo y la unicidad.
- *Alternativas*: Supabase Edge Functions (Deno), con más latencia y arranque en frío; API en Vercel Functions, que añade otra capa y otra región.

### 2. Modelo de datos
- `days(challenge_date pk, number)`: un día de juego y su número correlativo (para "#12").
- `questions(id, challenge_date fk, position 1..3, prompt)`.
- `answers(id, question_id fk, label, normalized, tier)`, con `unique(question_id, normalized)`. `tier` es un enum `siempre|ayer|retro|vintage|reliquia` y los puntos salen de una función inmutable `tier_points(tier)`. Un índice parcial único `(question_id) where tier = 'reliquia'` más una comprobación en la carga del contenido aseguran exactamente una Reliquia.
- `plays(id, user_id fk auth.users on delete cascade, challenge_date, started_at, completed_at, total_points)`, con `unique(user_id, challenge_date)`.
- `question_attempts(id, play_id fk, question_id, reading_ends_at, ends_at, closed_at, points)`, con `unique(play_id, question_id)`.
- `submissions(attempt_id fk, answer_id fk, created_at)`, con clave primaria `(attempt_id, answer_id)`: la unicidad impide duplicados incluso con peticiones concurrentes.
- `player_settings` no existe en el servidor: los ajustes de audio viven en `localStorage`.

### 3. Día de juego calculado en la base de datos
`current_challenge_date() = ((now() at time zone 'Europe/Madrid') - interval '9 hours')::date`. Postgres gestiona el horario de verano. El margen de 15 minutos tras el cambio se comprueba en `start_question` comparando con la hora de inicio del día siguiente.

### 4. Temporización autoritativa
`start_question` fija `reading_ends_at = now() + 3 s` y `ends_at = reading_ends_at + 60 s`, y devuelve también `server_now`. El cliente calcula el desfase `server_now - Date.now()` y pinta la cuenta atrás con él. `submit_answer` acepta solo si `now()` está en `[reading_ends_at, ends_at + 2 s]` y `closed_at is null`. Al reanudar, `get_today` devuelve el estado de cada intento; si `now() > ends_at + 2 s`, el intento se cierra al leerlo.

### 5. Normalización propia (no `unaccent`)
`unaccent` convierte `ñ` en `n` ("año" pasaría a ser "ano"). Se usa una función inmutable `bn_normalize(text)`: `lower`, `translate` de vocales con tilde, grave, circunfleja y diéresis a la vocal simple (conservando `ñ`), `btrim` y colapso de espacios con `regexp_replace`. Una columna generada `answers.normalized` la aplica. El cliente tiene una copia en TypeScript (`normalize.ts`), usada solo para detectar repetidos al instante; se prueba contra la misma batería de casos que la versión SQL.

### 6. Sugerencias con `fuzzystrmatch`
`suggest_answer(attempt_id, text)` requiere al menos 3 caracteres y busca entre las respuestas de la pregunta no dadas aún:
- distancia de Levenshtein ≤ 1 si el texto tiene de 3 a 5 caracteres, y ≤ 2 si tiene 6 o más; o
- para 4 caracteres o más, que la respuesta empiece por el texto y le falten 3 caracteres como mucho (completa terminaciones como plurales).

Devuelve una sola etiqueta, la de menor distancia (en caso de empate, por orden alfabético; nunca por rareza). El cliente llama con un *debounce* de 200 ms y cancela la petición anterior. Las listas son pequeñas (<200 entradas), así que un recorrido secuencial basta; no se necesita índice de trigramas.
- *Alternativa descartada*: mandar la lista al cliente (como hash o cifrada) para sugerir en local, porque no se puede hacer búsqueda aproximada sobre hashes y la lista quedaría expuesta.

### 7. Porcentajes calculados al consultar
`get_day_results` calcula, por cada respuesta del jugador, `count(submissions de esa respuesta) / count(intentos cerrados de esa pregunta)`. Al volumen esperado basta; si crece, se pasará a una vista materializada refrescada con `pg_cron`.

### 8. Contenido como ficheros validados
- `content/days/AAAA-MM-DD.json`: 3 preguntas con su lista de respuestas `{label, tier}`. Un esquema `zod` valida: 3 preguntas, exactamente una Reliquia por pregunta, sin repetidos tras normalizar y un mínimo de 25 respuestas por pregunta.
- Reparto orientativo por pregunta: ~35 % "Lo de siempre", ~25 % "De ayer", ~20 % "Retro", ~20 % "Vintage" y una "Reliquia".
- `pnpm content:push --env dev|prod` valida y hace *upsert* con la clave `service_role`, solo desde la máquina de un desarrollador y nunca en CI.
- **El repositorio MUST ser privado**, porque contiene las respuestas.
- Las curiosidades por año viven en `src/content/years.json` (1850–2026) y van en el bundle, porque no son secretas.

### 9. Identidad con Supabase Auth
- Inicio de sesión anónimo (`signInAnonymously`) al arrancar si no hay sesión.
- Vincular email: `updateUser({ email })`, que convierte la cuenta anónima en permanente sin cambiar su `user_id`.
- Otro dispositivo: `signInWithOtp({ email, shouldCreateUser: false })`.
- Borrado: `delete_my_account()` borra `auth.users`, y el `on delete cascade` arrastra el resto.
- Plantillas de email en español. Se activan límites de frecuencia de Supabase para inicios anónimos y OTP. No se usa CAPTCHA: el único gratuito razonable sería de terceros, lo que choca con el spec `privacy-compliance`.

### 10. Frontend
- React Router con las rutas `/`, `/jugar`, `/resultados`, `/estadisticas`, `/cuenta` y `/privacidad`.
- Estado de partida en un *reducer* (`useGameMachine`) alimentado por las respuestas de las RPC; sin librería de estado global.
- Capa `src/api/` con funciones tipadas sobre `supabase-js`, usando los tipos generados con `supabase gen types typescript`.
- Lógica pura y testeable separada en `src/domain/`: `normalize`, `yearTravel`, `shareText`, `eraForYear` y `tiers`.

### 11. Estilo retro y temas de época
- Tailwind v4 con variables CSS por época (`data-era="1980s"`).
- Épocas: 2020s, 2010s, 2000s, 1990s, 1980s, 1970s, 1960s, 1950s, 1940s, 1930s, 1920s, 1910s, 1900s y `1850-1899`.
- La interfaz base usa estética CRT/pixel: tipografías OFL autoalojadas con `@fontsource` (Press Start 2P para títulos y VT323 para texto), sin Google Fonts, por el RGPD.
- Logo en SVG/pixel art creado en el propio proyecto.

### 12. Audio con Web Audio API
- Un módulo `audio/engine.ts` con un único `AudioContext`, creado de forma diferida y reanudado en el primer gesto del jugador.
- Efectos a base de osciladores (`square`/`triangle`) y envolventes ADSR.
- Música: un secuenciador sencillo de patrones chiptune programado con `AudioContext.currentTime`.
- Dos `GainNode` separados (efectos y música), controlados desde los ajustes en `localStorage`.

### 13. Entornos y despliegue
- Dos proyectos de Supabase en `eu-central-1`: `backtonostalgia-dev` y `backtonostalgia-prod`.
- Migraciones en `supabase/migrations`, aplicadas con `supabase db push`.
- En local se trabaja contra el proyecto dev, sin Docker (change `docker-opcional-en-local`).
- Docker es opcional: hace falta para `supabase start`, que usan los e2e y pgTAP, y para SonarQube.
- Vercel: los *previews* apuntan a dev y la rama `main` a prod, mediante las variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_PUBLIC_URL`.
- PWA con `vite-plugin-pwa`: manifiesto, iconos y caché de la app; las RPC nunca se cachean.

### 14. Calidad y CI
- GitHub Actions con un workflow independiente por comprobación (`.github/workflows/{format,lint,test,build,sonarqube}.yml`) y una acción compuesta común para preparar el entorno:
  - `format`: `prettier --check`.
  - `lint`: ESLint y `tsc --noEmit`.
  - `test`: Vitest con cobertura `lcov`.
  - `sonarqube`: genera su propia cobertura y exige el quality gate.
- SonarQube Community es gratuito: en CI se levanta un contenedor efímero, se crea el *quality gate* con `scripts/sonar-setup.sh` y se analiza con `sonar.qualitygate.wait=true`. En local, `docker-compose.sonar.yml` con el mismo script. SonarQube Cloud solo es gratuito para repositorios públicos y el nuestro es privado (decisión 8).
- *Quality gate* "Back to Nostalgia" sobre código global, porque un servidor efímero no tiene histórico para medir "código nuevo":
  - cobertura ≥ 80 %;
  - duplicación ≤ 3 %;
  - calificaciones de fiabilidad, seguridad y mantenibilidad = A;
  - 0 *security hotspots* sin revisar.
- Tests:
  - Vitest + Testing Library para el dominio y los componentes;
  - pgTAP (`supabase test db`) para las funciones SQL;
  - Playwright para el flujo completo, siempre contra Supabase local (en CI, o en local con Docker), con `playwright-cli` para explorar durante el desarrollo.

## Risks / Trade-offs

- [Curiosidades históricas generadas por IA con errores] → Revisión humana de `years.json` antes del lanzamiento y fuentes anotadas en cada entrada.
- [Rareza fija mal calibrada: respuestas "Reliquia" demasiado obvias] → El porcentaje real de jugadores se registra, así que se puede revisar el contenido futuro con datos. Las rarezas ya jugadas no cambian.
- [Sondeo de `suggest_answer` para extraer la lista] → Mínimo de 3 caracteres, una sola sugerencia, solo con una pregunta abierta propia (60 s) y límite de frecuencia por intento en la función. Riesgo residual aceptado.
- [Latencia de las sugerencias desde fuera de Europa] → Público objetivo en España; *debounce* y cancelación de peticiones.
- [Spam de cuentas anónimas] → Límites de frecuencia de Supabase. Una cuenta nueva solo permite jugar el reto una vez más, sin beneficio en ninguna clasificación.
- [Plan gratuito de Supabase pausado por inactividad en dev] → Aceptado; prod tendrá uso diario.
- [El job de SonarQube en CI tarda ~3-4 min y consume minutos del plan gratuito] → Se ejecuta solo en *pull requests* a `main` y en *pushes* a `main`.
- [El límite de 1850 puede ser corto o largo] → Constante configurable (`MIN_YEAR`) que se revisará con la media real de puntuaciones.

## Migration Plan

Despliegue inicial, sin migración de datos:
1. Crear los proyectos de Supabase y aplicar las migraciones a dev.
2. Cargar el contenido en dev.
3. Hacer pruebas E2E contra *previews*.
4. Aplicar las migraciones y el contenido a prod.
5. Publicar `main` en Vercel.

Marcha atrás: Vercel permite volver a un despliegue anterior al instante; las migraciones nuevas se escriben siempre de forma aditiva.

## Open Questions

- Dominio definitivo (afecta solo a `VITE_PUBLIC_URL` y al texto para compartir).
- Fecha de lanzamiento, que fija el número del reto #1.
- Año mínimo definitivo tras observar la media de puntuaciones.
