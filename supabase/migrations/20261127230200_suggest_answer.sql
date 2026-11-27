-- Sugerencias de autocompletado (design.md, decisión 6; spec answer-input).

create extension if not exists fuzzystrmatch with schema extensions;

-- Contador para el límite de frecuencia por intento.
alter table public.question_attempts
  add column suggestions integer not null default 0;

-- Devuelve como mucho una respuesta parecida al texto, de entre las que el
-- jugador aún no ha dado, o null. Nunca devuelve la rareza.
--   * mínimo 3 caracteres (tras normalizar);
--   * distancia de Levenshtein <= 1 con 3-5 caracteres y <= 2 con 6 o más, o
--   * con 4 caracteres o más, que la respuesta empiece por el texto y le
--     falten 3 caracteres como mucho;
--   * gana la de menor distancia y, si empatan, la primera en orden alfabético;
--   * sin sugerencia si el texto ya coincide con una respuesta;
--   * solo con la pregunta abierta y como mucho 150 consultas por intento
--     (con el debounce de 200 ms del cliente sobra para 60 s).
create function public.suggest_answer(p_attempt_id bigint, p_text text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_normalized text := public.bn_normalize(coalesce(p_text, ''));
  v_length integer := char_length(public.bn_normalize(coalesce(p_text, '')));
  v_question_id bigint;
  v_count integer;
begin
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

revoke execute on function public.suggest_answer(bigint, text) from public, anon;
grant execute on function public.suggest_answer(bigint, text) to authenticated;
