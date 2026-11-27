-- 3.3 start_question: lectura de 3 s, respuesta de 60 s, orden de las
-- preguntas, una partida por día y margen de 15 min tras el cambio de día.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);
\ir helpers/game.psql

select pg_temp.logout();
select throws_ok($$select public.start_question(1)$$, '42501', null, 'anon no puede iniciar preguntas');

-- Orden y temporización --------------------------------------------------------
select pg_temp.login('ana');
select pg_temp.at('2030-03-12 10:00 Europe/Madrid');

select throws_ok($$select public.start_question(2)$$, 'P0001', 'question_out_of_order',
                 'no se puede empezar por la segunda pregunta');
select throws_ok($$select public.start_question(4)$$, 'P0002', 'question_not_found',
                 'no existe una cuarta pregunta');

select public.start_question(1) as q1 \gset
select is((:'q1'::jsonb) ->> 'status', 'reading', 'la pregunta empieza en lectura');
select is((:'q1'::jsonb) ->> 'prompt', 'Día 12 · P1', 'devuelve el enunciado');
select is(((:'q1'::jsonb) ->> 'reading_ends_at')::timestamptz, timestamptz '2030-03-12 10:00:03 Europe/Madrid',
          'la lectura dura 3 s');
select is(((:'q1'::jsonb) ->> 'ends_at')::timestamptz, timestamptz '2030-03-12 10:01:03 Europe/Madrid',
          'la respuesta dura 60 s tras la lectura');
select is(((:'q1'::jsonb) ->> 'server_now')::timestamptz, timestamptz '2030-03-12 10:00 Europe/Madrid',
          'devuelve la hora del servidor para calcular el desfase');
select is((:'q1'::jsonb) -> 'reveal', 'null'::jsonb, 'no revela nada al empezar');

select pg_temp.at('2030-03-12 10:00:30 Europe/Madrid');
select is(public.start_question(1) ->> 'attempt_id', (:'q1'::jsonb) ->> 'attempt_id',
          'volver a iniciarla reanuda el mismo intento');
select throws_ok($$select public.start_question(2)$$, 'P0001', 'question_in_progress',
                 'no se puede empezar otra con una abierta');

select public.finish_question(((:'q1'::jsonb) ->> 'attempt_id')::bigint);
select lives_ok($$select public.start_question(2)$$, 'tras cerrar la primera se puede empezar la segunda');

select pg_temp.as_admin();
select is((select count(*)::integer from public.plays where user_id = pg_temp.uid('ana')), 1,
          'una sola partida por día');

-- Margen de 15 minutos tras el cambio de día -----------------------------------
-- beto empieza a las 08:58 y juega la pregunta 3 a las 09:05: cuenta para el día anterior.
select pg_temp.login('beto');
select pg_temp.play_question(1, '2030-03-13 08:58 Europe/Madrid', array['Móvil']);
select pg_temp.play_question(2, '2030-03-13 08:59 Europe/Madrid', array['Llave']);
select pg_temp.at('2030-03-13 09:05 Europe/Madrid');
select (public.start_question(3) ->> 'attempt_id')::bigint as b3 \gset
select pg_temp.as_admin();
select is(
  (select q.challenge_date::text
     from public.question_attempts qa
     join public.questions q on q.id = qa.question_id
    where qa.id = :b3),
  '2030-03-12',
  'a las 09:05 la pregunta 3 es la del reto del día anterior'
);

-- carla empieza a las 08:58, juega una pregunta y vuelve a las 09:16: tarde.
select pg_temp.login('carla');
select pg_temp.play_question(1, '2030-03-13 08:58 Europe/Madrid', array['Dedal']);
select pg_temp.at('2030-03-13 09:16 Europe/Madrid');
select throws_ok($$select public.start_question(2)$$, 'P0001', 'question_out_of_order',
                 'pasado el margen ya no se puede seguir el reto anterior');
-- Un error deshace todo lo que hizo la llamada, también el cierre perezoso;
-- la siguiente llamada que no falla (aquí get_today) cierra la partida.
select public.get_today();
select pg_temp.as_admin();
select isnt(
  (select completed_at from public.plays where user_id = pg_temp.uid('carla') and challenge_date = '2030-03-12'),
  null,
  'la partida anterior queda cerrada'
);
select is(
  (select total_points from public.plays where user_id = pg_temp.uid('carla') and challenge_date = '2030-03-12'),
  10,
  'con 0 puntos en las preguntas no iniciadas'
);

select * from finish();
rollback;
