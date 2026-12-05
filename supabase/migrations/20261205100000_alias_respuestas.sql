-- Alias de respuestas (cambio contenido-amplio-con-alias; spec answer-input).
--   1. Tabla answer_aliases: otras formas de escribir una respuesta. Secreta.
--   2. submit_answer: un alias no se acepta; si su respuesta ya está dada,
--      devuelve duplicate.
--   3. suggest_answer: un alias exacto sugiere su forma principal (con
--      cualquier longitud); la búsqueda aproximada mira también los alias.
--   4. content_snapshot y content_upsert_day cargan y comparan los alias.

-- ---------------------------------------------------------------------------
-- 1. Tabla de alias
-- ---------------------------------------------------------------------------
-- question_id se repite para poder exigir que cada forma sea única en su
-- pregunta. Que un alias no coincida con una forma principal (otra tabla) lo
-- comprueban content_upsert_day y content:check.

create table public.answer_aliases (
  id bigint generated always as identity primary key,
  answer_id bigint not null references public.answers (id) on delete cascade,
  question_id bigint not null references public.questions (id) on delete cascade,
  label text not null,
  normalized text generated always as (public.bn_normalize(label)) stored,
  check (normalized <> ''),
  unique (question_id, normalized)
);

create index answer_aliases_answer_id_idx on public.answer_aliases (answer_id);

comment on table public.answer_aliases is
  'Otras formas de escribir una respuesta (sinónimos, plurales...). Secreta: nunca se expone al cliente.';

alter table public.answer_aliases enable row level security;
revoke all on table public.answer_aliases from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. submit_answer
-- ---------------------------------------------------------------------------
-- Igual que en 20261205090000_endurecer_seguridad.sql, salvo que, si el texto
-- no es una forma principal pero sí el alias de una respuesta que el jugador
-- ya ha dado, devuelve duplicate con la forma principal. Un alias nunca se
-- registra: el cliente pide entonces la sugerencia (suggest_answer).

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
  if v_normalized = '' or char_length(v_normalized) > 100 then
    return jsonb_build_object('status', 'invalid');
  end if;

  select id, label into v_answer_id, v_label
    from public.answers
   where question_id = v_attempt.question_id and normalized = v_normalized;

  if v_answer_id is null then
    -- Alias de una respuesta ya dada: "Ya la tienes".
    select a.label into v_label
      from public.answer_aliases al
      join public.answers a on a.id = al.answer_id
      join public.submissions s on s.answer_id = a.id and s.attempt_id = v_attempt.id
     where al.question_id = v_attempt.question_id and al.normalized = v_normalized;
    if v_label is not null then
      return jsonb_build_object('status', 'duplicate', 'label', v_label);
    end if;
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

-- ---------------------------------------------------------------------------
-- 3. suggest_answer
-- ---------------------------------------------------------------------------
-- Orden de búsqueda (design, decisión 3), siempre entre las respuestas que el
-- jugador aún no ha dado y devolviendo su forma principal:
--   1. alias exacto, con cualquier longitud (hasta 100, como submit_answer);
--   2. si el texto ya es una forma principal, ninguna sugerencia;
--   3. entre 3 y 50 caracteres, búsqueda aproximada sobre las formas
--      principales y los alias: Levenshtein <= 1 con 3-5 caracteres y <= 2
--      con 6 o más, o, con 4 o más, prefijo al que le faltan 1-3 caracteres.
--      Gana la de menor distancia y, si empatan, la primera forma principal
--      en orden alfabético.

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
  v_label text;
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

  if v_question_id is null or v_count > 150 or v_length = 0 or v_length > 100 then
    return null;
  end if;

  -- 1. Alias exacto.
  select a.label into v_label
    from public.answer_aliases al
    join public.answers a on a.id = al.answer_id
   where al.question_id = v_question_id
     and al.normalized = v_normalized
     and not exists (select 1 from public.submissions s
                      where s.attempt_id = p_attempt_id and s.answer_id = a.id);
  if v_label is not null then
    return v_label;
  end if;

  -- 2. Ya es una forma principal (o el alias de una respuesta ya dada).
  if v_length < 3 or v_length > 50 then
    return null;
  end if;
  if exists (select 1 from public.answers
              where question_id = v_question_id and normalized = v_normalized) then
    return null;
  end if;

  -- 3. Búsqueda aproximada sobre todas las formas.
  return (
    select f.label
      from (
        select a.id, a.label, a.normalized as main, a.normalized as form
          from public.answers a
         where a.question_id = v_question_id
        union all
        select a.id, a.label, a.normalized, al.normalized
          from public.answer_aliases al
          join public.answers a on a.id = al.answer_id
         where al.question_id = v_question_id
      ) f
     where not exists (select 1 from public.submissions s
                        where s.attempt_id = p_attempt_id and s.answer_id = f.id)
       and (
         extensions.levenshtein(v_normalized, f.form) <= case when v_length <= 5 then 1 else 2 end
         or (v_length >= 4
             and char_length(f.form) - v_length between 1 and 3
             and left(f.form, v_length) = v_normalized)
       )
     order by extensions.levenshtein(v_normalized, f.form), f.main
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
-- 4. Carga del contenido con alias
-- ---------------------------------------------------------------------------
-- Cada respuesta de la instantánea lleva sus alias, ordenados por su forma
-- normalizada, o [] si no tiene: así los días cargados antes, sin alias,
-- siguen comparándose igual con su JSON y devuelven 'unchanged'.

create or replace function private.content_snapshot(p_date date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_agg(
           jsonb_build_object(
             'position', q.position,
             'prompt', q.prompt,
             'answers', (select jsonb_agg(
                                  jsonb_build_object(
                                    'label', a.label,
                                    'tier', a.tier,
                                    'aliases', coalesce(
                                      (select jsonb_agg(al.label order by al.normalized)
                                         from public.answer_aliases al
                                        where al.answer_id = a.id),
                                      '[]'::jsonb)
                                  )
                                  order by a.normalized)
                           from public.answers a
                          where a.question_id = q.id)
           )
           order by q.position
         )
    from public.questions q
   where q.challenge_date = p_date;
$$;

-- p_questions: [{ "prompt": "...", "answers": [{ "label": "...", "tier": "siempre",
--                 "aliases": ["...", ...] }, ...] }, x3]   ("aliases" es opcional)
-- Devuelve 'created', 'updated', 'renumbered' o 'unchanged'.
create or replace function public.content_upsert_day(p_date date, p_number integer, p_questions jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new jsonb;
  v_current jsonb := private.content_snapshot(p_date);
  v_current_number integer;
  v_question jsonb;
  v_position bigint;
  v_question_id bigint;
  v_clash text;
begin
  if jsonb_typeof(p_questions) <> 'array' or jsonb_array_length(p_questions) <> 3 then
    raise exception 'content_invalid: el día % debe tener 3 preguntas', p_date;
  end if;

  select jsonb_agg(
           jsonb_build_object(
             'position', q.ord,
             'prompt', q.value ->> 'prompt',
             'answers', (select jsonb_agg(
                                  jsonb_build_object(
                                    'label', a.value ->> 'label',
                                    'tier', a.value ->> 'tier',
                                    'aliases', coalesce(
                                      (select jsonb_agg(al.value order by public.bn_normalize(al.value #>> '{}'))
                                         from jsonb_array_elements(coalesce(nullif(a.value -> 'aliases', 'null'::jsonb), '[]'::jsonb)) al),
                                      '[]'::jsonb)
                                  )
                                  order by public.bn_normalize(a.value ->> 'label'))
                           from jsonb_array_elements(q.value -> 'answers') a)
           )
           order by q.ord
         )
    into v_new
    from jsonb_array_elements(p_questions) with ordinality as q(value, ord);

  select number into v_current_number from public.days where challenge_date = p_date;

  if v_current = v_new then
    if v_current_number = p_number then
      return 'unchanged';
    end if;
    update public.days set number = p_number where challenge_date = p_date;
    return 'renumbered';
  end if;

  if exists (select 1
               from public.question_attempts qa
               join public.questions q on q.id = qa.question_id
              where q.challenge_date = p_date) then
    raise exception 'day_already_played: el día % ya se ha jugado y su contenido no puede cambiar', p_date;
  end if;

  -- Día sin jugar: se reescribe entero.
  delete from public.questions where challenge_date = p_date;
  insert into public.days (challenge_date, number)
  values (p_date, p_number)
  on conflict (challenge_date) do update set number = excluded.number;

  for v_question, v_position in
    select t.value, t.ord from jsonb_array_elements(p_questions) with ordinality as t(value, ord)
  loop
    insert into public.questions (challenge_date, position, prompt)
    values (p_date, v_position, v_question ->> 'prompt')
    returning id into v_question_id;

    insert into public.answers (question_id, label, tier)
    select v_question_id, a ->> 'label', (a ->> 'tier')::public.tier
      from jsonb_array_elements(v_question -> 'answers') a;

    insert into public.answer_aliases (answer_id, question_id, label)
    select ans.id, v_question_id, al.value #>> '{}'
      from jsonb_array_elements(v_question -> 'answers') a
      join public.answers ans
        on ans.question_id = v_question_id
       and ans.normalized = public.bn_normalize(a ->> 'label')
     cross join jsonb_array_elements(coalesce(nullif(a -> 'aliases', 'null'::jsonb), '[]'::jsonb)) al;

    select al.label into v_clash
      from public.answer_aliases al
      join public.answers a on a.question_id = al.question_id and a.normalized = al.normalized
     where al.question_id = v_question_id
     limit 1;
    if v_clash is not null then
      raise exception 'content_invalid: el alias "%" de la pregunta % del día % repite una respuesta',
        v_clash, v_position, p_date;
    end if;

    if (select count(*) from public.answers
         where question_id = v_question_id and tier = 'reliquia') <> 1 then
      raise exception 'content_invalid: la pregunta % del día % debe tener una Reliquia', v_position, p_date;
    end if;
  end loop;

  return case when v_current is null then 'created' else 'updated' end;
end;
$$;

revoke execute on function public.content_upsert_day(date, integer, jsonb) from public, anon, authenticated;
grant execute on function public.content_upsert_day(date, integer, jsonb) to service_role;
