-- Sugerencias más precisas (cambio sugerencias-mas-precisas; spec answer-input,
-- requisito "Umbral de parecido de la sugerencia").
--
-- Igual que suggest_answer en 20261207011500_alias_a_la_primera.sql, salvo el
-- umbral de la búsqueda aproximada. Antes: distancia 1 hasta 5 caracteres y 2
-- desde 6, con cualquier primera letra, lo que daba sugerencias como
-- "tienda" → "Agenda" o "maleta" → "Paleta". Ahora:
--   * distancia 1 hasta 7 caracteres y 2 a partir de 8;
--   * la misma primera letra que la forma, salvo si el texto tiene 7 o más.
-- La compleción de prefijo, el orden, el límite de consultas y el mínimo de
-- 3 caracteres no cambian.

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

  -- 2. Búsqueda aproximada sobre todas las formas: distancia 1 hasta 7
  --    caracteres y 2 desde 8, con la misma primera letra salvo a partir de
  --    7 caracteres; o el principio de una forma a la que faltan de 1 a 3.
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
         (extensions.levenshtein(v_normalized, f.form) <= case when v_length <= 7 then 1 else 2 end
          and (v_length >= 7 or left(f.form, 1) = left(v_normalized, 1)))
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
revoke execute on function public.suggest_answer(bigint, text) from public, anon;
grant execute on function public.suggest_answer(bigint, text) to authenticated;
