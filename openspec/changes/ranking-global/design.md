# Design

## Context

- **Puntos por día.** `public.plays` guarda una fila por jugador y día de juego, con `total_points` y `completed_at`. Son la única fuente del ranking: no hace falta recalcular nada a partir de las respuestas.
- **Partidas que se cierran tarde.** `private.refresh_play` da una partida por terminada solo cuando alguien la consulta: `get_today`, `get_day_results` o `get_my_stats` del propio jugador. Una partida abandonada se queda con `completed_at = null` indefinidamente.
- **API cerrada.**
  - El cliente solo usa RPC `security definer`.
  - Las tablas de `public` nacen sin privilegios para `anon` y `authenticated` y con RLS activado.
  - `supabase/tests/api_surface_test.sql` comprueba la lista exacta de funciones que puede ejecutar `authenticated`.
  - `anon` no puede ejecutar nada, así que sin identidad no se puede consultar el ranking.
- **Identidad.** Sin identidad guardada no se llama al servidor (`useAuth().player === null`). Las pantallas que necesitan datos muestran una tarjeta de invitación, como en `/estadisticas`.
- **Borrado.** `delete_my_account` y `private.purge_inactive_anonymous_users` borran de `auth.users`. Todo lo que cuelgue de `auth.users` con `on delete cascade` se borra con la cuenta.
- **Cliente.** Las páginas reciben las RPC por `useGameApi()` (`GameApi` en `src/game/types.ts`, `createGameApi` en `src/game/gameApi.ts`), y los tests usan el doble `src/test/fakeGameApi.ts`.
- El cambio `grupos` reutilizará el cálculo del ranking con otro conjunto de jugadores y otros nombres.

## Goals / Non-Goals

**Goals:**
- Una sola función interna calcula cualquier clasificación a partir de un periodo y un conjunto de participantes con su nombre. El ranking global es el primer uso; los grupos serán el segundo.
- El servidor es la única fuente de las reglas del nombre: formato, unicidad, reservados y frecuencia. El cliente solo adelanta el formato para dar el mensaje sin esperar.
- El ranking no filtra nada que el juego oculte: ni respuestas ni puntos de preguntas abiertas.

**Non-Goals:**
- Tablas precalculadas o vistas materializadas (ver Risks).
- Tiempo real: el ranking se consulta al abrir la pantalla o cambiar de pestaña, sin suscripciones.
- Paginación más allá de las 100 primeras filas.

## Decisions

### 1. Tabla `profiles` para el nombre

```sql
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text,                     -- null: sin nombre (se lo ha quitado)
  username_key text generated always as (public.bn_normalize(username)) stored,
  username_changed_at timestamptz,   -- límite de 1 cambio por minuto
  check (username is null or char_length(username) between 3 and 20)
);
create unique index profiles_username_key on public.profiles (username_key)
  where username is not null;
```

- `username_key` reutiliza `bn_normalize`. Ignora mayúsculas, tildes y diéresis y conserva la ñ, igual que las respuestas, y el índice único parcial garantiza la unicidad incluso con peticiones concurrentes.
- **Quitar el nombre pone `username = null` en lugar de borrar la fila.** Así se conserva `username_changed_at` y el límite de frecuencia sigue valiendo tras quitarlo.
- **Borrado:** el `on delete cascade` hace que `delete_my_account` y la purga por inactividad se lleven el nombre sin tocar esas funciones.
- *Alternativa descartada:* guardar el nombre en `auth.users.raw_user_meta_data`. El jugador puede escribir esos metadatos con `updateUser`, así que se saltaría la validación, y no se puede poner un índice único.

### 2. RPC del nombre

- `get_my_profile() → jsonb`: devuelve `{ username }`, con `username` a null si no hay nombre.
- `set_username(p_username text) → jsonb`: devuelve `{ status, username? }`.
  - Hay un `status` por cada mensaje de la spec: `ok`, `invalid_length`, `invalid_chars`, `reserved`, `taken` y `too_many`.
  - **Pasos:**
    1. Si el texto supera los 100 caracteres en bruto, responde `invalid_length` sin procesarlo.
    2. Quita los espacios de los extremos y reduce a uno los seguidos.
    3. Comprueba la longitud, que va de 3 a 20.
    4. Comprueba los caracteres permitidos con `^[[:alnum:] _.-]+$` y exige al menos un `[[:alnum:]]`. Se usan clases POSIX porque en la base de datos (UTF-8) cubren ñ, tildes y diéresis.
       *Comprobado (tarea 1.3, Supabase local, `en_US.UTF-8`):* aceptan "Peña", "Ñandú", "Müller" y "José_9", y también letras de cualquier alfabeto ("Ελένη", "Мария", "日本"). Rechazan los emojis y los signos.
       El usuario decidió (2026-12-12) admitir cualquier alfabeto, como dice la spec, aunque permite nombres que se ven iguales con letras de otro alfabeto (una "с" cirílica en "Lucia"). La alternativa era limitarse al alfabeto latino.
    5. Comprueba los reservados.
    6. Comprueba la frecuencia: `username_changed_at` de hace menos de 60 s da `too_many`.
    7. Hace `insert ... on conflict (user_id) do update`. Una violación del índice único se captura y responde `taken`.
  - Guardar el mismo nombre que ya se tiene devuelve `ok` sin tocar `username_changed_at`.
- **Validación reutilizable:** los pasos 1 a 5 viven en `private.check_display_name(p_text text, p_max integer, p_reserved boolean default true) returns jsonb`, que devuelve `{ status, name }` con el nombre limpio. `set_username` la llama con 20, y el cambio `grupos` la reutilizará para los nombres en los grupos (20, con reservados) y los nombres de grupo (30, sin reservados).
- `clear_username() → jsonb`: devuelve `{ status }`, con `ok` o `too_many`, y pone `username = null`.
- Todas usan `private.require_uid()`, no reciben ningún identificador de jugador y siguen el patrón de permisos de siempre (`revoke ... from public, anon` y `grant ... to authenticated`).
- **Reservados:** están en `private.reserved_usernames`, una función inmutable con la lista. Se comparan con `bn_normalize(nombre)` sin espacios, `_`, `.` ni `-`, para que "Back.To.Nostalgia" o "ad min" también se rechacen.
- *Alternativa descartada:* devolver errores con `raise exception`. Un `status` permite el mensaje exacto de la spec sin depender del texto del error, igual que hace `submit_answer`.

### 3. Cálculo del ranking reutilizable

`private.leaderboard(p_from date, p_to date, p_entries ...)` hace todo el cálculo, y `public.get_ranking(p_period text)` es la capa pública para el global.

- **Límites del periodo** (`private.period_bounds(p_period)`), con `v_today := public.current_challenge_date()`:
  - `day`: de `v_today` a `v_today`;
  - `week`: de `v_today - (extract(isodow from v_today) - 1)` a `v_today`;
  - `month`: de `date_trunc('month', v_today)::date` a `v_today`;
  - `all`: sin límite inferior.
  - Un valor desconocido lanza el error `invalid_period`.
- **Participantes:** la función interna recibe la consulta de participantes (`user_id`, nombre visible, clave de orden) en lugar de leer `profiles`.
  - El global pasa los perfiles con `username is not null`.
  - Los grupos pasarán los miembros con su apodo.
  - Se implementa con una tabla temporal, o con un parámetro `p_group_id` nulo que cambia el `join`: lo que resulte más simple y testeable en la tarea 2.4, sin cambiar la firma pública.
- **Consulta** (esquema):

```sql
with scores as (
  select e.user_id, e.display_name, e.sort_key, sum(p.total_points)::integer as points
    from entries e
    join public.plays p on p.user_id = e.user_id
   where p.completed_at is not null
     and p.challenge_date between coalesce(p_from, '-infinity') and p_to
   group by e.user_id, e.display_name, e.sort_key
), ranked as (
  select *, rank() over (order by points desc) as position,
            row_number() over (order by points desc, sort_key, display_name) as ord
    from scores
)
select jsonb_build_object(
  'period', p_period, 'from', p_from, 'to', p_to,
  'total', (select count(*) from ranked),
  'rows', (select jsonb_agg(... order by ord) from ranked where ord <= 100),
  'me', (select jsonb_build_object('position', position, 'points', points, 'name', display_name)
           from ranked where user_id = v_uid),
  'has_name', exists (select 1 from entries where user_id = v_uid)
);
```

- `rank()` da los empates compartidos (1, 1, 3). `ord` fija el orden alfabético dentro del empate (`sort_key` es `username_key`) y el corte de las 100 filas.
- Cada fila lleva `me: true` si es la del jugador, para destacarla. El cliente añade la fila `me` al final solo si no está entre las 100.
- **Solo partidas terminadas** (`completed_at is not null`): es lo que cumple "nunca revelar puntos de una pregunta abierta" (spec `leaderboard`). `total_points` solo se rellena al terminar.
- **Índice:** `create index plays_completed_by_date on public.plays (challenge_date, user_id) include (total_points) where completed_at is not null;`
- *Alternativa descartada:* sumar `question_attempts.points` de las preguntas cerradas para que el ranking se mueva durante la partida. Deja ver, desde otra pestaña, cuánto vale cada pregunta nada más cerrarla, y complica la consulta. La spec pide partidas terminadas.

### 4. Cierre periódico de partidas abandonadas

- `private.close_stale_plays()` recorre las partidas con `completed_at is null` que ya pueden cerrarse y llama a `private.refresh_play` para cada una. Una partida puede cerrarse cuando tiene algún intento abierto con `ends_at + 2 s` pasado, o cuando su día ya terminó (`challenge_date < current_challenge_date()`).
- `refresh_play` ya decide si la partida termina: tres preguntas cerradas, o pasado el margen de 15 minutos sin preguntas abiertas. No se duplica esa regla.
- `pg_cron` la ejecuta cada 15 minutos (`*/15 * * * *`, con el nombre `close-stale-plays`). Así una partida abandonada queda cerrada como mucho a las 09:30, dentro de los 30 minutos que pide la spec. La cadencia no depende de la zona horaria.
- Usa `private.bn_now()`, así que los tests pgTAP pueden fijar la hora.
- *Alternativa descartada:* cerrar las partidas al consultar el ranking. Sería trabajo de escritura dentro de una lectura que puede llegar a miles de partidas, y además bloquearía filas de otros jugadores.

### 5. Cliente

- `GameApi` (`src/game/types.ts`) suma `getMyProfile`, `setUsername`, `clearUsername` y `getRanking(period)`, implementados en `createGameApi` y en `fakeGameApi`. Se reutilizan el contexto, el manejo de errores (`GameFailure`) y los dobles que ya usan las páginas.
- **Lógica pura en `src/domain/username.ts`:** limpiar espacios, comprobar longitud y caracteres, y los mensajes de la spec por `status`. Es la misma regla que el servidor, para avisar sin ir a la red. El servidor vuelve a validar siempre.
- `src/pages/RankingPage.tsx`:
  - título "Ranking" en su tarjeta (spec `page-title`);
  - pestañas "Hoy", "Semana", "Mes" e "Histórico" con `aria-pressed`, siguiendo el patrón de botones de `DESIGN.md`;
  - una lista ordenada con posición, nombre y puntos;
  - la fila propia destacada;
  - los estados de las specs: sin identidad, sin nombre, vacío, cargando (skeleton) y error.
  - Cada pestaña se pide al pulsarla. Se guarda en memoria la respuesta de las ya vistas mientras la pantalla está abierta.
- **"Tu cuenta":** sección nueva "Tu nombre en el ranking", entre "Tu identidad" y "Borrar mis datos". Tiene un campo con el nombre actual, "Guardar nombre", "Quitar mi nombre" con confirmación en dos pasos (como "Borrar mis datos") y el aviso sin código.
- **Pie:** `FOOTER_LINKS` suma `{ to: '/ranking', label: 'Ranking' }` después de "Estadísticas". La ruta va en `src/App.tsx`.
- `src/api/database.types.ts` se regenera con `supabase gen types` para las RPC nuevas.

## Risks / Trade-offs

- [El histórico suma todas las partidas de los jugadores con nombre en cada consulta] → Si crece, se añade una tabla de totales por jugador que se actualice al terminar cada partida, sin cambiar la API (`get_ranking` sigue igual).
  *Medido (tarea 2.4, Supabase local):* con 5000 jugadores con nombre y 90 días (450 000 partidas), `get_ranking` tarda unos 90 ms en "all", 48 ms en "week" y 22 ms en "day".
  - La primera versión unía participantes y partidas antes de agregar, y tardaba unos 200 ms en "all" (257 ms en frío).
  - PL/pgSQL no ejecuta en paralelo el `select ... into`, así que "all" recorre la tabla entera (seq scan, que es lo correcto al leerla toda) sin ayuda de los workers.
  - Agregar primero las partidas por jugador y unir después con los participantes lo dejó en unos 90 ms.
  - "day" y "week" usan el rango de fechas del índice parcial.
  - No hace falta la tabla de totales.
- [Una partida abandonada tarda hasta el día siguiente en contar] → Es lo que permite no revelar puntos antes de tiempo. La spec lo fija en "como mucho 30 minutos después del fin de su plazo".
- [Nombres ofensivos o que se parecen a otros ("Lucia_Perez" frente a "Lucia Perez")] → La unicidad solo ignora mayúsculas y tildes, como se decidió. La lista de reservados cubre la suplantación del juego. No hay moderación manual (fuera de alcance, ver proposal.md).
- [Identidades de usar y tirar para conocer las respuestas antes de jugar con la buena] → Riesgo asumido en proposal.md. Si aparece, se puede exigir código de cuenta para tener nombre sin cambiar el modelo de datos.
- [Nombre perdido al perder el navegador sin código] → La sección avisa. El nombre queda ocupado hasta la purga por inactividad (365 días), y no se ofrece recuperarlo.
- [Las clases POSIX dependen de la configuración regional de la base de datos] → La tarea 2.1 lo prueba en Supabase local, y la decisión 2 recoge la alternativa de la lista explícita.

## Migration Plan

1. Una migración nueva (`*_ranking_global.sql`) crea `profiles`, el índice de `plays`, las funciones privadas y públicas con sus permisos, y el trabajo de `pg_cron`. No cambia datos existentes: nadie tiene nombre al principio.
2. Se aplica en local y con `pnpm db:test`. Luego, con la confirmación del usuario, en dev y en prod con `supabase db push`.
3. El frontend se despliega después de la migración. Si se despliega antes, `/ranking` y la sección del nombre muestran el error con "Reintentar" hasta que la migración llegue.
4. **Vuelta atrás:** una migración que haga `cron.unschedule('close-stale-plays')` y borre las funciones nuevas y `profiles`. Las partidas cerradas por el trabajo quedan cerradas, con el mismo resultado que si el jugador hubiera vuelto.
