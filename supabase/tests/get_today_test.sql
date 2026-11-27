-- 3.2 get_today: estado del día y de la partida, sin enunciados de preguntas
-- no iniciadas, y cierre perezoso de los intentos caducados.
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);
\ir helpers/game.psql

-- Sin sesión -----------------------------------------------------------------
select pg_temp.logout();
select throws_ok($$select public.get_today()$$, '42501', null, 'anon no puede llamar a get_today');

-- Día sin empezar --------------------------------------------------------------
select pg_temp.login('ana');
select pg_temp.at('2030-03-12 10:00 Europe/Madrid');
select is(public.get_today() ->> 'challenge_date', '2030-03-12', 'el día de juego es el de hoy');
select is((public.get_today() ->> 'number')::integer, 2, 'devuelve el número del reto');
select is((public.get_today() ->> 'available')::boolean, true, 'el reto está disponible');
select is(public.get_today() -> 'play', 'null'::jsonb, 'sin partida empezada');
select is((public.get_today() ->> 'server_now')::timestamptz, timestamptz '2030-03-12 10:00 Europe/Madrid',
          'devuelve la hora del servidor');
select is((public.get_today() ->> 'next_challenge_at')::timestamptz,
          timestamptz '2030-03-13 09:00 Europe/Madrid',
          'devuelve cuándo empieza el siguiente reto');
select is(jsonb_array_length(public.get_today() -> 'questions'), 3, 'hay 3 preguntas');
select is(
  public.get_today() -> 'questions',
  '[{"position": 1, "status": "pending"}, {"position": 2, "status": "pending"}, {"position": 3, "status": "pending"}]'::jsonb,
  'las preguntas no iniciadas no muestran su enunciado'
);

-- Antes de las 09:00 se juega el día anterior ---------------------------------
select pg_temp.at('2030-03-12 08:30 Europe/Madrid');
select is(public.get_today() ->> 'challenge_date', '2030-03-11', 'a las 08:30 se juega el día anterior');

-- Día sin contenido ------------------------------------------------------------
select pg_temp.at('2030-03-20 10:00 Europe/Madrid');
select is((public.get_today() ->> 'available')::boolean, false, 'un día sin contenido no está disponible');
select is(public.get_today() -> 'questions', '[]'::jsonb, 'un día sin contenido no tiene preguntas');

-- Pregunta en curso ------------------------------------------------------------
select pg_temp.at('2030-03-12 10:00 Europe/Madrid');
select public.start_question(1);
select pg_temp.at('2030-03-12 10:00:01 Europe/Madrid');
select is(public.get_today() #>> '{questions,0,status}', 'reading', 'durante los 3 primeros segundos, lectura');

select pg_temp.at('2030-03-12 10:00:10 Europe/Madrid');
select public.submit_answer((public.get_today() #>> '{questions,0,attempt_id}')::bigint, 'movil');
select is(public.get_today() #>> '{questions,0,status}', 'open', 'después, la pregunta está abierta');
select is(public.get_today() #>> '{questions,0,prompt}', 'Día 12 · P1', 'la pregunta iniciada muestra su enunciado');
select is(public.get_today() #> '{questions,0,accepted}', '["Móvil"]'::jsonb, 'muestra las respuestas aceptadas');
select is(public.get_today() #> '{questions,0,reveal}', 'null'::jsonb, 'no revela la rareza con la pregunta abierta');
select is(public.get_today() -> 'questions' -> 1, '{"position": 2, "status": "pending"}'::jsonb,
          'la siguiente pregunta sigue oculta');

-- Volver con la pregunta caducada: se cierra al leer ---------------------------
select pg_temp.at('2030-03-12 10:05 Europe/Madrid');
select is(public.get_today() #>> '{questions,0,status}', 'closed', 'una pregunta caducada aparece cerrada');
select is((public.get_today() #>> '{questions,0,reveal,points}')::integer, 1, 'y muestra el revelado con sus puntos');
select pg_temp.as_admin();
select is(
  (select closed_at from public.question_attempts qa join public.plays p on p.id = qa.play_id
    where p.user_id = pg_temp.uid('ana')),
  timestamptz '2030-03-12 10:01:03 Europe/Madrid',
  'el intento caducado se cierra a la hora en que acabó'
);

-- Partida terminada ------------------------------------------------------------
select pg_temp.login('ana');
select pg_temp.play_question(2, '2030-03-12 10:06 Europe/Madrid', array['Dedal']);
select pg_temp.play_question(3, '2030-03-12 10:07 Europe/Madrid', array[]::text[]);
select isnt(public.get_today() #>> '{play,completed_at}', null, 'la partida queda terminada');
select is((public.get_today() #>> '{play,total_points}')::integer, 11, 'con la suma de los puntos');

-- Margen de 15 minutos tras el cambio de día -----------------------------------
select pg_temp.login('beto');
select pg_temp.at('2030-03-13 08:58 Europe/Madrid');
select public.start_question(1);
select pg_temp.at('2030-03-13 09:05 Europe/Madrid');
select is(public.get_today() ->> 'challenge_date', '2030-03-12',
          'a las 09:05 sigue en la partida empezada antes de las 09:00');
select pg_temp.at('2030-03-13 09:20 Europe/Madrid');
select is(public.get_today() ->> 'challenge_date', '2030-03-13',
          'pasado el margen, pasa al día nuevo');

select * from finish();
rollback;
