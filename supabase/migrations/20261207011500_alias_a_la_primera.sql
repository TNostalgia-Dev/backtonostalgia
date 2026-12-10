-- Alias a la primera (cambio alias-a-la-primera-y-respuestas-obvias; spec answer-input).
--   1. submit_answer: un alias se acepta como su respuesta, se registra con
--      ella y devuelve su forma principal; si ya estaba dada, es repetida.
--   2. suggest_answer: un alias exacto ya no lleva a una sugerencia, porque
--      el envío lo acepta. La búsqueda aproximada no cambia.

-- ---------------------------------------------------------------------------
-- 1. submit_answer
-- ---------------------------------------------------------------------------
-- Igual que en 20261205100000_alias_respuestas.sql, salvo que, si el texto
-- no es una forma principal, se busca entre los alias de la pregunta. La
-- forma principal o el alias llevan a la misma respuesta y al mismo registro:
-- accepted con la forma principal o, si ya estaba, duplicate.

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
    -- Alias: cuenta como su respuesta.
    select a.id, a.label into v_answer_id, v_label
      from public.answer_aliases al
      join public.answers a on a.id = al.answer_id
     where al.question_id = v_attempt.question_id and al.normalized = v_normalized;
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

-- ---------------------------------------------------------------------------
-- 2. suggest_answer
-- ---------------------------------------------------------------------------
-- Orden de búsqueda, siempre entre las respuestas que el jugador aún no ha
-- dado y devolviendo su forma principal:
--   1. si el texto ya es una forma principal o un alias, ninguna sugerencia
--      (submit_answer ya lo acepta o lo da por repetido);
--   2. entre 3 y 50 caracteres, búsqueda aproximada sobre las formas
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

  -- 1. Ya es una forma principal o un alias.
  if exists (select 1 from public.answers
              where question_id = v_question_id and normalized = v_normalized)
     or exists (select 1 from public.answer_aliases
                 where question_id = v_question_id and normalized = v_normalized) then
    return null;
  end if;

  -- 2. Búsqueda aproximada sobre todas las formas.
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
