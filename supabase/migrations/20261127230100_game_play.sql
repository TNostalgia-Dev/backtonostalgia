-- Flujo de juego (design.md, decisiones 1 y 4; specs daily-challenge,
-- answer-input y rarity-scoring): get_today, start_question, submit_answer y
-- finish_question.
--
-- Tiempos:
--   lectura            3 s desde start_question
--   respuesta          60 s desde el fin de la lectura
--   tolerancia de red  2 s tras el fin de la respuesta
--   margen de día      una partida empezada antes de las 09:00 se puede
--                      seguir jugando hasta las 09:15

-- ---------------------------------------------------------------------------
-- Funciones internas
-- ---------------------------------------------------------------------------

create function private.require_uid()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return v_uid;
end;
$$;

-- Puntos de un intento: suma de las rarezas de sus respuestas aceptadas.
create function private.attempt_points(p_attempt_id bigint)
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(public.tier_points(a.tier)), 0)::integer
    from public.submissions s
    join public.answers a on a.id = s.answer_id
   where s.attempt_id = p_attempt_id;
$$;

-- Cierra los intentos caducados de una partida y, si procede, la da por
-- terminada: al cerrar la tercera pregunta, o cuando ha pasado el margen de
-- 15 minutos tras el cambio de día y no queda ninguna pregunta abierta (las
-- no iniciadas cuentan 0 puntos).
create function private.refresh_play(p_play_id bigint)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_play public.plays;
begin
  select * into v_play from public.plays where id = p_play_id for update;
  if not found or v_play.completed_at is not null then
    return;
  end if;

  update public.question_attempts qa
     set closed_at = qa.ends_at,
         points = private.attempt_points(qa.id)
   where qa.play_id = p_play_id
     and qa.closed_at is null
     and v_now > qa.ends_at + interval '2 seconds';

  if (select count(*) from public.question_attempts
       where play_id = p_play_id and closed_at is not null) = 3
     or (v_now >= public.challenge_day_start(v_play.challenge_date + 1) + interval '15 minutes'
         and not exists (select 1 from public.question_attempts
                          where play_id = p_play_id and closed_at is null))
  then
    update public.plays
       set completed_at = v_now,
           total_points = (select coalesce(sum(points), 0)
                             from public.question_attempts
                            where play_id = p_play_id)
     where id = p_play_id;
  end if;
end;
$$;

create function private.close_attempt(p_attempt_id bigint, p_closed_at timestamptz)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_play_id bigint;
begin
  update public.question_attempts
     set closed_at = p_closed_at,
         points = private.attempt_points(id)
   where id = p_attempt_id
     and closed_at is null
  returning play_id into v_play_id;

  if v_play_id is not null then
    perform private.refresh_play(v_play_id);
  end if;
end;
$$;

-- Día de juego en el que está el jugador: el de hoy o, durante el margen de
-- 15 minutos, el de ayer si tiene esa partida a medias.
create function private.active_date(p_uid uuid)
returns date
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_today date := public.challenge_date_at(v_now);
  v_prev_id bigint;
begin
  select id into v_prev_id
    from public.plays
   where user_id = p_uid
     and challenge_date = v_today - 1
     and completed_at is null;

  if v_prev_id is not null then
    perform private.refresh_play(v_prev_id);
    if v_now < public.challenge_day_start(v_today) + interval '15 minutes'
       and exists (select 1 from public.plays where id = v_prev_id and completed_at is null)
    then
      return v_today - 1;
    end if;
  end if;

  return v_today;
end;
$$;

-- Revelado de un intento cerrado: rareza y puntos de cada respuesta, total
-- de la pregunta y cuál era la Reliquia. Devuelve null si sigue abierto, para
-- que la rareza nunca salga antes del cierre.
create function private.attempt_reveal(p_attempt_id bigint)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'points', qa.points,
    'answers', coalesce(
      (select jsonb_agg(
                jsonb_build_object(
                  'label', a.label,
                  'tier', a.tier,
                  'points', public.tier_points(a.tier)
                )
                order by s.created_at, a.label
              )
         from public.submissions s
         join public.answers a on a.id = s.answer_id
        where s.attempt_id = qa.id),
      '[]'::jsonb
    ),
    'reliquia', (select a.label from public.answers a
                  where a.question_id = qa.question_id and a.tier = 'reliquia'),
    'found_reliquia', exists (select 1
                                from public.submissions s
                                join public.answers a on a.id = s.answer_id
                               where s.attempt_id = qa.id and a.tier = 'reliquia')
  )
  from public.question_attempts qa
  where qa.id = p_attempt_id
    and qa.closed_at is not null;
$$;

-- Estado de un intento tal como lo ve el jugador.
create function private.attempt_state(p_attempt_id bigint)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'attempt_id', qa.id,
    'position', q.position,
    'prompt', q.prompt,
    'status', case
                when qa.closed_at is not null then 'closed'
                when private.bn_now() < qa.reading_ends_at then 'reading'
                else 'open'
              end,
    'reading_ends_at', qa.reading_ends_at,
    'ends_at', qa.ends_at,
    'accepted', coalesce(
      (select jsonb_agg(a.label order by s.created_at, a.label)
         from public.submissions s
         join public.answers a on a.id = s.answer_id
        where s.attempt_id = qa.id),
      '[]'::jsonb
    ),
    'reveal', private.attempt_reveal(qa.id)
  )
  from public.question_attempts qa
  join public.questions q on q.id = qa.question_id
  where qa.id = p_attempt_id;
$$;

-- Intento del jugador actual, bloqueado para actualizarlo.
create function private.owned_attempt(p_attempt_id bigint)
returns public.question_attempts
language plpgsql
set search_path = ''
as $$
declare
  v_attempt public.question_attempts;
begin
  select qa.* into v_attempt
    from public.question_attempts qa
    join public.plays p on p.id = qa.play_id
   where qa.id = p_attempt_id
     and p.user_id = private.require_uid()
     for update of qa;

  if not found then
    raise exception 'attempt_not_found' using errcode = 'P0002';
  end if;
  return v_attempt;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------

-- Estado del día y de la partida del jugador. Las preguntas no iniciadas
-- solo devuelven su posición, nunca el enunciado.
create function public.get_today()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_now timestamptz := private.bn_now();
  v_date date := private.active_date(v_uid);
  v_play public.plays;
  v_number integer;
begin
  select * into v_play
    from public.plays
   where user_id = v_uid and challenge_date = v_date;
  if found then
    perform private.refresh_play(v_play.id);
    select * into v_play from public.plays where id = v_play.id;
  end if;

  select number into v_number from public.days where challenge_date = v_date;

  return jsonb_build_object(
    'server_now', v_now,
    'challenge_date', v_date,
    'number', v_number,
    'available', v_number is not null,
    'next_challenge_at', public.challenge_day_start(v_date + 1),
    'play_deadline', public.challenge_day_start(v_date + 1) + interval '15 minutes',
    'play', case
              when v_play.id is null then null
              else jsonb_build_object(
                'started_at', v_play.started_at,
                'completed_at', v_play.completed_at,
                'total_points', v_play.total_points
              )
            end,
    'questions', coalesce(
      (select jsonb_agg(
                case
                  when qa.id is null
                    then jsonb_build_object('position', q.position, 'status', 'pending')
                  else private.attempt_state(qa.id)
                end
                order by q.position
              )
         from public.questions q
         left join public.question_attempts qa
           on qa.question_id = q.id and qa.play_id = v_play.id
        where q.challenge_date = v_date),
      '[]'::jsonb
    )
  );
end;
$$;

-- Inicia una pregunta: 3 s de lectura y 60 s de respuesta medidos por el
-- servidor. Las preguntas se juegan en orden y de una en una. Si la pregunta
-- ya estaba iniciada, devuelve su estado (reanudación).
create function public.start_question(p_position integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_now timestamptz := private.bn_now();
  v_date date := private.active_date(v_uid);
  v_question_id bigint;
  v_play public.plays;
  v_attempt_id bigint;
begin
  select id into v_question_id
    from public.questions
   where challenge_date = v_date and position = p_position;
  if v_question_id is null then
    raise exception 'question_not_found' using errcode = 'P0002';
  end if;

  insert into public.plays (user_id, challenge_date, started_at)
  values (v_uid, v_date, v_now)
  on conflict (user_id, challenge_date) do nothing;

  select * into v_play
    from public.plays
   where user_id = v_uid and challenge_date = v_date
     for update;
  perform private.refresh_play(v_play.id);

  select id into v_attempt_id
    from public.question_attempts
   where play_id = v_play.id and question_id = v_question_id;

  if v_attempt_id is null then
    if exists (select 1 from public.plays where id = v_play.id and completed_at is not null) then
      raise exception 'play_completed';
    end if;
    if exists (select 1 from public.question_attempts
                where play_id = v_play.id and closed_at is null) then
      raise exception 'question_in_progress';
    end if;
    if (select count(*) from public.question_attempts where play_id = v_play.id)
       <> p_position - 1 then
      raise exception 'question_out_of_order';
    end if;

    insert into public.question_attempts (play_id, question_id, reading_ends_at, ends_at)
    values (v_play.id, v_question_id, v_now + interval '3 seconds', v_now + interval '63 seconds')
    returning id into v_attempt_id;
  end if;

  return jsonb_build_object('server_now', v_now) || private.attempt_state(v_attempt_id);
end;
$$;

-- Envía una respuesta. Nunca devuelve su rareza. Estados:
--   accepted   aceptada (devuelve la etiqueta de la lista)
--   duplicate  ya estaba en la lista del jugador
--   invalid    no está en la lista de respuestas
--   reading    todavía en la fase de lectura
--   closed     la pregunta está cerrada (o acaba de cerrarse por tiempo)
create function public.submit_answer(p_attempt_id bigint, p_text text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_attempt public.question_attempts := private.owned_attempt(p_attempt_id);
  v_normalized text := public.bn_normalize(coalesce(p_text, ''));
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

-- Cierra la pregunta (botón "Terminar" o fin del tiempo) y devuelve el
-- revelado. Es idempotente.
create function public.finish_question(p_attempt_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_attempt public.question_attempts := private.owned_attempt(p_attempt_id);
  v_play public.plays;
begin
  if v_attempt.closed_at is null then
    perform private.close_attempt(v_attempt.id, least(v_now, v_attempt.ends_at));
  end if;

  select * into v_play from public.plays where id = v_attempt.play_id;

  return jsonb_build_object(
    'attempt_id', v_attempt.id,
    'position', (select position from public.questions where id = v_attempt.question_id),
    'reveal', private.attempt_reveal(v_attempt.id),
    'play', jsonb_build_object(
      'completed_at', v_play.completed_at,
      'total_points', v_play.total_points
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos: solo jugadores con sesión (también las cuentas anónimas, que
-- usan el rol authenticated).
-- ---------------------------------------------------------------------------

revoke execute on function
  public.get_today(),
  public.start_question(integer),
  public.submit_answer(bigint, text),
  public.finish_question(bigint)
from public, anon;

grant execute on function
  public.get_today(),
  public.start_question(integer),
  public.submit_answer(bigint, text),
  public.finish_question(bigint)
to authenticated;
