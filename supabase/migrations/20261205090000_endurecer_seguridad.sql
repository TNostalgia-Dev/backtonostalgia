-- Endurecimiento de la seguridad (cambio endurecer-seguridad; specs
-- platform-security y privacy-compliance):
--   1. las funciones auxiliares dejan de estar en la API;
--   2. las tablas, secuencias y funciones nuevas de public nacen cerradas
--      para anon y authenticated;
--   3. submit_answer y suggest_answer descartan los textos de más de 200
--      caracteres antes de normalizarlos;
--   4. un trabajo diario de pg_cron borra las identidades anónimas inactivas.

-- ---------------------------------------------------------------------------
-- 1. Funciones auxiliares fuera de la API
-- ---------------------------------------------------------------------------
-- Solo las usan las RPC del juego (security definer, propiedad de postgres),
-- la columna generada de answers y los scripts con la clave secreta. Sin
-- sesión, bn_normalize con un texto de varios MB costaba segundos de CPU.

revoke execute on function
  public.bn_normalize(text),
  public.tier_points(public.tier),
  public.challenge_date_at(timestamptz),
  public.challenge_day_start(date),
  public.current_challenge_date()
from public, anon, authenticated;

grant execute on function
  public.bn_normalize(text),
  public.tier_points(public.tier),
  public.challenge_date_at(timestamptz),
  public.challenge_day_start(date),
  public.current_challenge_date()
to service_role;

-- ---------------------------------------------------------------------------
-- 2. Objetos cerrados por defecto
-- ---------------------------------------------------------------------------
-- Supabase concede por defecto todos los privilegios sobre lo que postgres
-- crea en public a anon y authenticated. Se retiran esos privilegios por
-- defecto y los que ya tenían las secuencias de las columnas identity.
-- El EXECUTE global de PUBLIC sobre las funciones no se puede quitar por
-- esquema: cada función nueva de public sigue necesitando su
-- "revoke ... from public", y supabase/tests/api_surface_test.sql lo vigila.

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated;

revoke all on all sequences in schema public from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Límite de tamaño antes de normalizar
-- ---------------------------------------------------------------------------
-- Mismas firmas y mismo comportamiento que en 20261127230100_game_play.sql y
-- 20261127230200_suggest_answer.sql, salvo el descarte de los textos de más
-- de 200 caracteres (en bruto), que ya no llegan a bn_normalize.

create or replace function public.submit_answer(p_attempt_id bigint, p_text text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_attempt public.question_attempts := private.owned_attempt(p_attempt_id);
  v_normalized text;
  v_answer_id bigint;
  v_label text;
begin
  if v_attempt.closed_at is not null then
    return jsonb_build_object('status', 'closed');
  end if;
  if v_now > v_attempt.ends_at + interval '2 seconds' then
    perform private.close_attempt(v_attempt.id, v_attempt.ends_at);
    return jsonb_build_object('status', 'closed');
  end if;
  if v_now < v_attempt.reading_ends_at then
    return jsonb_build_object('status', 'reading');
  end if;

  if char_length(coalesce(p_text, '')) > 200 then
    return jsonb_build_object('status', 'invalid');
  end if;

  v_normalized := public.bn_normalize(coalesce(p_text, ''));
  if v_normalized <> '' and char_length(v_normalized) <= 100 then
    select id, label into v_answer_id, v_label
      from public.answers
     where question_id = v_attempt.question_id and normalized = v_normalized;
  end if;
  if v_answer_id is null then
    return jsonb_build_object('status', 'invalid');
  end if;

  insert into public.submissions (attempt_id, answer_id, created_at)
  values (v_attempt.id, v_answer_id, v_now)
  on conflict do nothing;
  if not found then
    return jsonb_build_object('status', 'duplicate', 'label', v_label);
  end if;

  return jsonb_build_object(
    'status', 'accepted',
    'label', v_label,
    'accepted_count', (select count(*) from public.submissions where attempt_id = v_attempt.id)
  );
end;
$$;

create or replace function public.suggest_answer(p_attempt_id bigint, p_text text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_normalized text;
  v_length integer;
  v_question_id bigint;
  v_count integer;
begin
  -- Un texto demasiado largo no cuenta para el límite de consultas.
  if char_length(coalesce(p_text, '')) > 200 then
    return null;
  end if;

  v_normalized := public.bn_normalize(coalesce(p_text, ''));
  v_length := char_length(v_normalized);

  update public.question_attempts qa
     set suggestions = qa.suggestions + 1
    from public.plays p
   where qa.id = p_attempt_id
     and p.id = qa.play_id
     and p.user_id = private.require_uid()
     and qa.closed_at is null
     and v_now between qa.reading_ends_at and qa.ends_at + interval '2 seconds'
  returning qa.question_id, qa.suggestions into v_question_id, v_count;

  if v_question_id is null or v_count > 150 or v_length < 3 or v_length > 50 then
    return null;
  end if;

  if exists (select 1 from public.answers
              where question_id = v_question_id and normalized = v_normalized) then
    return null;
  end if;

  return (
    select a.label
      from public.answers a
     where a.question_id = v_question_id
       and not exists (select 1 from public.submissions s
                        where s.attempt_id = p_attempt_id and s.answer_id = a.id)
       and (
         extensions.levenshtein(v_normalized, a.normalized) <= case when v_length <= 5 then 1 else 2 end
         or (v_length >= 4
             and char_length(a.normalized) - v_length between 1 and 3
             and left(a.normalized, v_length) = v_normalized)
       )
     order by extensions.levenshtein(v_normalized, a.normalized), a.normalized
     limit 1
  );
end;
$$;

-- create or replace conserva los permisos; se repiten por claridad.
revoke execute on function
  public.submit_answer(bigint, text),
  public.suggest_answer(bigint, text)
from public, anon;
grant execute on function
  public.submit_answer(bigint, text),
  public.suggest_answer(bigint, text)
to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Borrado de identidades anónimas inactivas (spec privacy-compliance)
-- ---------------------------------------------------------------------------
-- Se borran las identidades anónimas (sin email vinculado) creadas hace más
-- de 365 días que no han empezado ninguna partida en los últimos 365 días.
-- El "on delete cascade" de plays arrastra intentos y respuestas. Usa
-- private.bn_now() para que los tests puedan fijar la hora.

create extension if not exists pg_cron with schema pg_catalog;

create function private.purge_inactive_anonymous_users()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_cutoff timestamptz := private.bn_now() - interval '365 days';
  v_deleted integer;
begin
  with deleted as (
    delete from auth.users u
     where u.is_anonymous
       and u.created_at < v_cutoff
       and not exists (select 1 from public.plays p
                        where p.user_id = u.id and p.started_at >= v_cutoff)
    returning u.id
  )
  select count(*)::integer into v_deleted from deleted;
  return v_deleted;
end;
$$;

revoke execute on function private.purge_inactive_anonymous_users() from public;

-- Cada día a las 03:30 UTC, lejos del cambio de día de las 09:00 de Madrid.
-- cron.schedule con un nombre existente actualiza el trabajo.
select cron.schedule(
  'purge-inactive-anonymous-users',
  '30 3 * * *',
  $$select private.purge_inactive_anonymous_users()$$
);
