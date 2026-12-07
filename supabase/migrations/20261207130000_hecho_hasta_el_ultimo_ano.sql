-- Hecho del año más allá del último año con hechos (spec time-travel-results,
-- "Hecho del año") e índice de plays.fact_id.
--   1. private.play_fact: si el destino es posterior al último año con hechos
--      publicados (por ejemplo, 0 puntos el 2 de enero de 2027, cuando aún no
--      hay hechos de 2027), el hecho sale de ese último año. La pantalla final
--      muestra el año del hecho ("Qué pasaba en 2026").
--   2. Índice de plays.fact_id: al borrar un hecho, el "on delete set null"
--      busca las partidas que lo tienen sin recorrer toda la tabla.

-- ---------------------------------------------------------------------------
-- 1. private.play_fact
-- ---------------------------------------------------------------------------
-- Igual que en 20261206122548_hechos_del_ano.sql, salvo el tope del año en el
-- último año con hechos. least() ignora el null de max() si no hay ninguno.

create or replace function private.play_fact(p_play public.plays)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_year integer;
  v_fact public.year_facts;
begin
  if p_play.completed_at is null then
    return null;
  end if;
  v_year := least(
    greatest(
      private.min_year(),
      extract(year from p_play.challenge_date)::integer - coalesce(p_play.total_points, 0)
    ),
    (select max(year) from public.year_facts)
  );

  select * into v_fact
    from public.year_facts
   where id = p_play.fact_id and year = v_year;
  if not found then
    select * into v_fact
      from public.year_facts
     where year = v_year
     order by random()
     limit 1;
    if not found then
      return null;
    end if;
    update public.plays set fact_id = v_fact.id where id = p_play.id;
  end if;

  return jsonb_build_object(
    'id', v_fact.id,
    'year', v_fact.year,
    'text', v_fact.text,
    'category', v_fact.category,
    'more_info', v_fact.more_info,
    'image', case
      when v_fact.image_path is null then null
      else jsonb_build_object(
        'path', v_fact.image_path,
        'width', v_fact.image_width,
        'height', v_fact.image_height,
        'alt', v_fact.image_alt
      )
    end
  );
end;
$$;

revoke execute on function private.play_fact(public.plays) from public;

-- ---------------------------------------------------------------------------
-- 2. Índice de plays.fact_id
-- ---------------------------------------------------------------------------

create index plays_fact_id_idx on public.plays (fact_id);
