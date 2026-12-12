-- Ranking global (cambio ranking-global; specs leaderboard, player-account,
-- platform-security y privacy-compliance):
--   1. nombre en el ranking (tabla profiles y sus RPC);
--   2. cálculo de clasificaciones reutilizable y ranking global;
--   3. cierre periódico de las partidas abandonadas.

-- ---------------------------------------------------------------------------
-- 1. Nombre en el ranking (design.md, decisiones 1 y 2)
-- ---------------------------------------------------------------------------
-- username es null cuando el jugador se ha quitado el nombre: la fila se
-- conserva para que username_changed_at siga limitando los cambios. El
-- "on delete cascade" hace que delete_my_account y la purga por inactividad
-- se lleven el nombre.

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text,
  username_key text generated always as (public.bn_normalize(username)) stored,
  username_changed_at timestamptz,
  check (username is null or char_length(username) between 3 and 20)
);

comment on table public.profiles is
  'Nombre del jugador en el ranking global (opcional). Sin nombre, no aparece en él.';

-- Único sin distinguir mayúsculas, tildes ni diéresis (conserva la ñ), también
-- con peticiones concurrentes.
create unique index profiles_username_key on public.profiles (username_key)
  where username is not null;

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;

-- Nombres que suplantan al juego o a su equipo. Se comparan sin mayúsculas,
-- tildes, espacios, "_", "." ni "-" (private.display_name_reserved_key).
create function private.reserved_usernames()
returns text[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select array[
    'admin', 'administrador', 'administradora', 'administracion', 'administrator',
    'moderador', 'moderadora', 'moderator', 'soporte', 'support', 'sistema', 'system',
    'staff', 'equipo', 'oficial', 'official', 'root', 'backtonostalgia'
  ];
$$;

create function private.display_name_reserved_key(p_name text)
returns text
language sql
immutable
strict
parallel safe
set search_path = ''
as $$
  select regexp_replace(public.bn_normalize(p_name), '[ _.-]', '', 'g');
$$;

-- Valida un nombre visible y lo devuelve limpio: { status, name }.
--   invalid_length  más de 100 caracteres en bruto (sin procesar) o fuera de 3..p_max
--   invalid_chars   caracteres fuera de letras, números, espacio, "_", "." y "-",
--                   o sin ninguna letra ni número
--   reserved        nombre reservado (solo con p_reserved)
-- Las clases POSIX admiten las letras de cualquier alfabeto (base de datos en
-- UTF-8) y dejan fuera los emojis y los signos. src/domain/username.ts aplica
-- la misma regla en el cliente. La reutiliza el cambio grupos.
create function private.check_display_name(p_text text, p_max integer, p_reserved boolean default true)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_name text;
begin
  if p_text is null or char_length(p_text) > 100 then
    return jsonb_build_object('status', 'invalid_length');
  end if;

  v_name := btrim(regexp_replace(p_text, '\s+', ' ', 'g'));

  if char_length(v_name) not between 3 and p_max then
    return jsonb_build_object('status', 'invalid_length');
  end if;
  if v_name !~ '^[[:alnum:] _.-]+$' or v_name !~ '[[:alnum:]]' then
    return jsonb_build_object('status', 'invalid_chars');
  end if;
  if p_reserved
     and private.display_name_reserved_key(v_name) = any (private.reserved_usernames())
  then
    return jsonb_build_object('status', 'reserved');
  end if;

  return jsonb_build_object('status', 'ok', 'name', v_name);
end;
$$;

revoke execute on function
  private.reserved_usernames(),
  private.display_name_reserved_key(text),
  private.check_display_name(text, integer, boolean)
from public;

create function public.get_my_profile()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'username',
    (select username from public.profiles where user_id = private.require_uid())
  );
$$;

-- Elige o cambia el nombre: { status, username? }, con status ok,
-- invalid_length, invalid_chars, reserved, taken o too_many. Guardar el mismo
-- nombre que ya se tiene no gasta el límite de un cambio por minuto.
create function public.set_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_now timestamptz := private.bn_now();
  v_check jsonb := private.check_display_name(p_username, 20);
  v_name text;
  v_profile public.profiles;
begin
  if v_check ->> 'status' <> 'ok' then
    return jsonb_build_object('status', v_check ->> 'status');
  end if;
  v_name := v_check ->> 'name';

  select * into v_profile from public.profiles where user_id = v_uid for update;
  if found and v_profile.username is not distinct from v_name then
    return jsonb_build_object('status', 'ok', 'username', v_name);
  end if;
  if found and v_profile.username_changed_at > v_now - interval '60 seconds' then
    return jsonb_build_object('status', 'too_many');
  end if;

  begin
    insert into public.profiles (user_id, username, username_changed_at)
    values (v_uid, v_name, v_now)
    on conflict (user_id) do update
      set username = excluded.username,
          username_changed_at = excluded.username_changed_at;
  exception when unique_violation then
    return jsonb_build_object('status', 'taken');
  end;

  return jsonb_build_object('status', 'ok', 'username', v_name);
end;
$$;

-- Quita el nombre: { status }, con ok o too_many. Sin nombre, no hace nada.
create function public.clear_username()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_now timestamptz := private.bn_now();
  v_profile public.profiles;
begin
  select * into v_profile from public.profiles where user_id = v_uid for update;
  if not found or v_profile.username is null then
    return jsonb_build_object('status', 'ok');
  end if;
  if v_profile.username_changed_at > v_now - interval '60 seconds' then
    return jsonb_build_object('status', 'too_many');
  end if;

  update public.profiles
     set username = null,
         username_changed_at = v_now
   where user_id = v_uid;

  return jsonb_build_object('status', 'ok');
end;
$$;

revoke execute on function
  public.get_my_profile(),
  public.set_username(text),
  public.clear_username()
from public, anon;
grant execute on function
  public.get_my_profile(),
  public.set_username(text),
  public.clear_username()
to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Clasificaciones (design.md, decisión 3)
-- ---------------------------------------------------------------------------

create index plays_completed_by_date on public.plays (challenge_date, user_id)
  include (total_points)
  where completed_at is not null;

-- Límites del periodo en curso, por día de juego (empieza a las 09:00 de
-- Madrid): day, week (de lunes a hoy), month (desde el día 1) y all (sin
-- límite inferior).
create function private.period_bounds(p_period text, out from_date date, out to_date date)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_today date := public.current_challenge_date();
begin
  to_date := v_today;
  case p_period
    when 'day' then from_date := v_today;
    when 'week' then from_date := v_today - (extract(isodow from v_today)::integer - 1);
    when 'month' then from_date := v_today - (extract(day from v_today)::integer - 1);
    when 'all' then from_date := null;
    else raise exception 'invalid_period' using errcode = '22023';
  end case;
end;
$$;

-- Clasificación de un periodo para un conjunto de participantes, dados como
-- arrays paralelos: usuario, nombre visible, clave de orden (para el orden
-- alfabético dentro de un empate) y, opcionalmente, un id de fila que se
-- devuelve al cliente en lugar del usuario (el cambio grupos lo usa).
-- Solo cuentan las partidas terminadas, para no revelar los puntos de una
-- pregunta antes de su cierre. Devuelve:
--   { period, from, to, total, has_name,
--     rows: [{ position, name, points, me[, id] }]  (como mucho 100),
--     me: { position, name, points[, id] } | null }
create function private.leaderboard(
  p_period text,
  p_uid uuid,
  p_user_ids uuid[],
  p_names text[],
  p_sort_keys text[],
  p_row_ids bigint[] default null
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_from date;
  v_to date;
  v_result jsonb;
begin
  select from_date, to_date into v_from, v_to from private.period_bounds(p_period);

  with entries as (
    select e.user_id, e.name, e.sort_key, e.row_id
      from unnest(p_user_ids, p_names, p_sort_keys, p_row_ids) as e(user_id, name, sort_key, row_id)
     where e.user_id is not null
  ),
  -- Se agregan primero las partidas y luego se unen con los participantes:
  -- PL/pgSQL no usa consultas en paralelo, y así el histórico con 450 000
  -- partidas baja de unos 200 ms a unos 90 (tarea 2.4, design.md, Risks).
  scores as (
    select e.user_id, e.name, e.sort_key, e.row_id, t.points
      from (select p.user_id, sum(p.total_points)::integer as points
              from public.plays p
             where p.completed_at is not null
               and p.challenge_date <= v_to
               and (v_from is null or p.challenge_date >= v_from)
             group by p.user_id) t
      join entries e on e.user_id = t.user_id
  ),
  ranked as (
    select s.*,
           rank() over (order by s.points desc)::integer as position,
           row_number() over (order by s.points desc, s.sort_key, s.name, s.user_id) as ord
      from scores s
  )
  select jsonb_build_object(
    'period', p_period,
    'from', v_from,
    'to', v_to,
    'total', (select count(*) from ranked),
    'has_name', p_uid = any (coalesce(p_user_ids, '{}')),
    'rows', coalesce(
      (select jsonb_agg(
                jsonb_strip_nulls(jsonb_build_object(
                  'position', r.position,
                  'name', r.name,
                  'points', r.points,
                  'me', r.user_id = p_uid,
                  'id', r.row_id
                ))
                order by r.ord)
         from ranked r
        where r.ord <= 100),
      '[]'::jsonb
    ),
    'me', (select jsonb_strip_nulls(jsonb_build_object(
                    'position', r.position,
                    'name', r.name,
                    'points', r.points,
                    'id', r.row_id
                  ))
             from ranked r
            where r.user_id = p_uid)
  )
  into v_result;

  return v_result;
end;
$$;

revoke execute on function
  private.period_bounds(text),
  private.leaderboard(text, uuid, uuid[], text[], text[], bigint[])
from public;

-- Ranking global: solo los jugadores con nombre, con todo su historial.
create function public.get_ranking(p_period text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_user_ids uuid[];
  v_names text[];
  v_keys text[];
begin
  select array_agg(user_id order by user_id),
         array_agg(username order by user_id),
         array_agg(username_key order by user_id)
    into v_user_ids, v_names, v_keys
    from public.profiles
   where username is not null;

  return private.leaderboard(p_period, v_uid, v_user_ids, v_names, v_keys);
end;
$$;

revoke execute on function public.get_ranking(text) from public, anon;
grant execute on function public.get_ranking(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Cierre periódico de las partidas abandonadas (design.md, decisión 4)
-- ---------------------------------------------------------------------------
-- private.refresh_play decide si una partida termina (tres preguntas cerradas,
-- o pasado el margen de 15 minutos tras el cambio de día sin preguntas
-- abiertas). Aquí solo se buscan las que pueden haber cambiado: con algún
-- intento caducado sin cerrar, o de un día que ya terminó. Devuelve cuántas
-- partidas ha revisado.

create function private.close_stale_plays()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_today date := public.challenge_date_at(v_now);
  v_play_id bigint;
  v_count integer := 0;
begin
  for v_play_id in
    select p.id
      from public.plays p
     where p.completed_at is null
       and (p.challenge_date < v_today
            or exists (select 1 from public.question_attempts qa
                        where qa.play_id = p.id
                          and qa.closed_at is null
                          and v_now > qa.ends_at + interval '2 seconds'))
     order by p.id
  loop
    perform private.refresh_play(v_play_id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke execute on function private.close_stale_plays() from public;

-- Cada 15 minutos: una partida abandonada queda cerrada como mucho a las 09:30
-- del día siguiente (spec leaderboard: 30 minutos tras el fin de su plazo).
select cron.schedule(
  'close-stale-plays',
  '*/15 * * * *',
  $$select private.close_stale_plays()$$
);
