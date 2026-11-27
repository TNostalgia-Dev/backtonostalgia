-- 3.6 finish_question: revelado (niveles, puntos y Reliquia) y total_points
-- al cerrar la tercera pregunta.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);
\ir helpers/game.psql

select pg_temp.login('ana');

-- Pregunta 1: encuentra la Reliquia y termina antes de tiempo -----------------
select pg_temp.at('2030-03-12 10:00 Europe/Madrid');
select (public.start_question(1) ->> 'attempt_id')::bigint as a1 \gset
select pg_temp.at('2030-03-12 10:00:10 Europe/Madrid');
select public.submit_answer(:a1, 'Dedal');
select public.submit_answer(:a1, 'Móvil');
select pg_temp.at('2030-03-12 10:00:40 Europe/Madrid');
select public.finish_question(:a1) as f1 \gset

select is((:'f1'::jsonb) #> '{reveal,answers}',
          '[{"label": "Dedal", "tier": "reliquia", "points": 10}, {"label": "Móvil", "tier": "siempre", "points": 1}]'::jsonb,
          'revela el nivel y los puntos de cada respuesta');
select is(((:'f1'::jsonb) #>> '{reveal,points}')::integer, 11, 'revela el total de la pregunta');
select is((:'f1'::jsonb) #>> '{reveal,reliquia}', 'Dedal', 'revela cuál era la Reliquia');
select is(((:'f1'::jsonb) #>> '{reveal,found_reliquia}')::boolean, true, 'indica que la encontró');
select is((:'f1'::jsonb) #> '{play,completed_at}', 'null'::jsonb, 'la partida sigue en curso');

select pg_temp.as_admin();
select is((select closed_at from public.question_attempts where id = :a1),
          timestamptz '2030-03-12 10:00:40 Europe/Madrid',
          '"Terminar" cierra la pregunta en ese momento');
select pg_temp.login('ana');

select pg_temp.at('2030-03-12 10:00:45 Europe/Madrid');
select is(public.finish_question(:a1) -> 'reveal', (:'f1'::jsonb) -> 'reveal', 'terminar otra vez no cambia nada');

-- Pregunta 2: sin respuestas ---------------------------------------------------
select pg_temp.at('2030-03-12 10:01 Europe/Madrid');
select (public.start_question(2) ->> 'attempt_id')::bigint as a2 \gset
select pg_temp.at('2030-03-12 10:01:20 Europe/Madrid');
select public.finish_question(:a2) as f2 \gset
select is(((:'f2'::jsonb) #>> '{reveal,points}')::integer, 0, 'sin respuestas, 0 puntos');
select is(((:'f2'::jsonb) #>> '{reveal,found_reliquia}')::boolean, false, 'indica que no encontró la Reliquia');
select is((:'f2'::jsonb) #>> '{reveal,reliquia}', 'Dedal', 'y le muestra cuál era');

-- Pregunta 3: cierre de la partida ---------------------------------------------
select pg_temp.at('2030-03-12 10:02 Europe/Madrid');
select (public.start_question(3) ->> 'attempt_id')::bigint as a3 \gset
select pg_temp.at('2030-03-12 10:02:10 Europe/Madrid');
select public.submit_answer(:a3, 'Pañuelo');
select public.submit_answer(:a3, 'Carta');
select pg_temp.at('2030-03-12 10:02:30 Europe/Madrid');
select public.finish_question(:a3) as f3 \gset
select is(((:'f3'::jsonb) #>> '{play,total_points}')::integer, 19,
          'al cerrar la tercera, la puntuación del día es la suma (11 + 0 + 8)');
select is(((:'f3'::jsonb) #>> '{play,completed_at}')::timestamptz, timestamptz '2030-03-12 10:02:30 Europe/Madrid',
          'y la partida queda terminada');

-- Otro jugador no puede ver el revelado de ana
select pg_temp.login('beto');
select throws_ok(format('select public.finish_question(%s)', :a1), 'P0002', 'attempt_not_found',
                 'no se puede terminar ni ver el intento de otro jugador');

select * from finish();
rollback;
