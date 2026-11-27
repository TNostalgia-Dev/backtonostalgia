-- Resultados del día y estadísticas del jugador (specs player-progress y
-- time-travel-results).

-- Resumen de un día jugado: por cada pregunta cerrada, las respuestas del
-- jugador con su rareza y el porcentaje de jugadores que cerraron esa
-- pregunta y dieron la misma respuesta (design.md, decisión 7). El porcentaje
-- es provisional mientras el día de juego siga abierto. Sin p_date, usa el
-- día de juego actual. Devuelve null si el jugador no jugó ese día.
create function public.get_day_results(p_date date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_date date := coalesce(p_date, private.active_date(v_uid));
  v_play public.plays;
begin
  select * into v_play
    from public.plays
   where user_id = v_uid and challenge_date = v_date;
  if not found then
    return null;
  end if;
  perform private.refresh_play(v_play.id);
  select * into v_play from public.plays where id = v_play.id;

  return jsonb_build_object(
    'challenge_date', v_date,
    'number', (select number from public.days where challenge_date = v_date),
    'provisional', public.current_challenge_date() <= v_date,
    'completed_at', v_play.completed_at,
    'total_points', v_play.total_points,
    'questions', coalesce(
      (select jsonb_agg(
                jsonb_build_object(
                  'position', q.position,
                  'prompt', q.prompt,
                  'points', qa.points,
                  'reliquia', (select a.label from public.answers a
                                where a.question_id = q.id and a.tier = 'reliquia'),
                  'answers', coalesce(
                    (select jsonb_agg(
                              jsonb_build_object(
                                'label', a.label,
                                'tier', a.tier,
                                'points', public.tier_points(a.tier),
                                'percent', round(
                                  100.0 * (select count(*)
                                             from public.submissions s2
                                             join public.question_attempts qa2 on qa2.id = s2.attempt_id
                                            where s2.answer_id = a.id
                                              and qa2.closed_at is not null)
                                  / (select count(*)
                                       from public.question_attempts qa3
                                      where qa3.question_id = q.id
                                        and qa3.closed_at is not null)
                                )::integer
                              )
                              order by s.created_at, a.label
                            )
                       from public.submissions s
                       join public.answers a on a.id = s.answer_id
                      where s.attempt_id = qa.id),
                    '[]'::jsonb
                  )
                )
                order by q.position
              )
         from public.question_attempts qa
         join public.questions q on q.id = qa.question_id
        where qa.play_id = v_play.id
          and qa.closed_at is not null),
      '[]'::jsonb
    )
  );
end;
$$;

-- Estadísticas a partir de las partidas terminadas. Los años de destino los
-- calcula el cliente (src/domain/yearTravel.ts), que aplica el año mínimo:
-- aquí se devuelven la fecha y los puntos de la mejor partida y el año más
-- lejano sin limitar (furthest_year).
create function public.get_my_stats()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_play_id bigint;
  v_result jsonb;
begin
  -- Cierra las partidas abandonadas cuyo plazo ya pasó.
  for v_play_id in
    select id from public.plays where user_id = v_uid and completed_at is null
  loop
    perform private.refresh_play(v_play_id);
  end loop;

  with done as (
    select challenge_date, total_points
      from public.plays
     where user_id = v_uid and completed_at is not null
  ),
  islands as (
    select challenge_date,
           challenge_date - (row_number() over (order by challenge_date))::integer as grp
      from done
  ),
  streaks as (
    select count(*)::integer as length, max(challenge_date) as last_date
      from islands
     group by grp
  ),
  best as (
    select challenge_date, total_points
      from done
     order by total_points desc, challenge_date
     limit 1
  ),
  tiers as (
    select t.tier,
           (select count(*)
              from public.plays p
              join public.question_attempts qa on qa.play_id = p.id and qa.closed_at is not null
              join public.submissions s on s.attempt_id = qa.id
              join public.answers a on a.id = s.answer_id
             where p.user_id = v_uid and a.tier = t.tier)::integer as found_count
      from unnest(enum_range(null::public.tier)) as t(tier)
  )
  select jsonb_build_object(
    'days_played', (select count(*) from done),
    'average_points', (select round(avg(total_points), 1) from done),
    'best_points', (select total_points from best),
    'best_date', (select challenge_date from best),
    'furthest_year', (select min(extract(year from challenge_date)::integer - total_points) from done),
    'current_streak', coalesce(
      (select length from streaks
        where last_date >= public.current_challenge_date() - 1
        order by last_date desc
        limit 1),
      0
    ),
    'best_streak', coalesce((select max(length) from streaks), 0),
    'found_by_tier', (select jsonb_object_agg(tier, found_count) from tiers)
  )
  into v_result;

  return v_result;
end;
$$;

revoke execute on function public.get_day_results(date), public.get_my_stats() from public, anon;
grant execute on function public.get_day_results(date), public.get_my_stats() to authenticated;
