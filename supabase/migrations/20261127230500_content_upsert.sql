-- Carga del contenido diario (design.md, decisión 8; tarea 4.3).
-- La usa pnpm content:push con la clave secreta (rol service_role), nunca el
-- cliente. Cada día se carga en una sola transacción.
--
-- Rareza fija (spec rarity-scoring): un día que alguien ya ha jugado no se
-- puede modificar; solo puede cambiar su número.

-- Contenido de un día tal como está guardado, con la misma forma que el que
-- envía content:push, para poder compararlos.
create function private.content_snapshot(p_date date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_agg(
           jsonb_build_object(
             'position', q.position,
             'prompt', q.prompt,
             'answers', (select jsonb_agg(jsonb_build_object('label', a.label, 'tier', a.tier)
                                          order by a.normalized)
                           from public.answers a
                          where a.question_id = q.id)
           )
           order by q.position
         )
    from public.questions q
   where q.challenge_date = p_date;
$$;

-- p_questions: [{ "prompt": "...", "answers": [{ "label": "...", "tier": "siempre" }, ...] }, x3]
-- Devuelve 'created', 'updated', 'renumbered' o 'unchanged'.
create function public.content_upsert_day(p_date date, p_number integer, p_questions jsonb)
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
begin
  if jsonb_typeof(p_questions) <> 'array' or jsonb_array_length(p_questions) <> 3 then
    raise exception 'content_invalid: el día % debe tener 3 preguntas', p_date;
  end if;

  select jsonb_agg(
           jsonb_build_object(
             'position', q.ord,
             'prompt', q.value ->> 'prompt',
             'answers', (select jsonb_agg(jsonb_build_object('label', a.value ->> 'label', 'tier', a.value ->> 'tier')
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
