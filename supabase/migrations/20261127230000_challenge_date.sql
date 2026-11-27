-- Día de juego (design.md, decisión 3; spec daily-challenge).
-- El día de juego empieza a las 09:00 Europe/Madrid. Postgres aplica el
-- horario de verano al convertir con la zona horaria.

-- Funciones internas: el esquema private no está expuesto por la API, y anon
-- y authenticated no tienen acceso a él.
create schema if not exists private;
revoke all on schema private from public;

-- Hora del servidor. Los tests pgTAP pueden fijarla con
--   select set_config('bn.now', '2030-03-12 10:00 Europe/Madrid', true);
-- Solo se respeta en conexiones directas como postgres (session_user). Las
-- peticiones de la API llegan como authenticator y siempre usan now().
create function private.bn_now()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select coalesce(
    case
      when session_user = 'postgres'
        then nullif(current_setting('bn.now', true), '')::timestamptz
    end,
    now()
  );
$$;

-- Día de juego al que pertenece un instante.
create function public.challenge_date_at(ts timestamptz)
returns date
language sql
stable
strict
parallel safe
set search_path = ''
as $$
  select ((ts at time zone 'Europe/Madrid') - interval '9 hours')::date;
$$;

-- Instante en que empieza un día de juego (las 09:00 en Madrid).
create function public.challenge_day_start(d date)
returns timestamptz
language sql
stable
strict
parallel safe
set search_path = ''
as $$
  select (d + time '09:00') at time zone 'Europe/Madrid';
$$;

create function public.current_challenge_date()
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select public.challenge_date_at(private.bn_now());
$$;
