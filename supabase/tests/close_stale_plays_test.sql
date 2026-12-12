-- Cierre periódico de las partidas abandonadas (cambio ranking-global,
-- design.md, decisión 4; spec leaderboard, "Partidas abandonadas en el
-- ranking"). Depende del reloj del servidor: solo se verifica aquí.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);
\ir helpers/game.psql

-- ana cierra dos preguntas el día 12 (1 + 10 puntos) y no inicia la tercera.
select pg_temp.login('ana');
select pg_temp.play_question(1, '2030-03-12 10:00 Europe/Madrid', array['Móvil']);
select pg_temp.play_question(2, '2030-03-12 10:01 Europe/Madrid', array['Dedal']);

-- beto cierra dos e inicia la tercera, pero la abandona sin terminarla.
select pg_temp.login('beto');
select pg_temp.play_question(1, '2030-03-12 10:00 Europe/Madrid', array['Llave']);
select pg_temp.play_question(2, '2030-03-12 10:01 Europe/Madrid', array['Carta']);
select pg_temp.at('2030-03-12 10:05 Europe/Madrid');
select public.start_question(3);

-- carla está respondiendo la primera pregunta ahora mismo.
select pg_temp.login('carla');
select pg_temp.at('2030-03-12 10:10 Europe/Madrid');
select public.start_question(1);

select pg_temp.as_admin();

create function pg_temp.completed(p_name text) returns boolean
language sql as $$
  select completed_at is not null from public.plays
   where user_id = pg_temp.uid(p_name) and challenge_date = '2030-03-12'
$$;

-- 10:10:30: la tercera de beto caducó a las 10:06:05 (lectura 3 s, 60 s y 2 s de margen).
select pg_temp.at('2030-03-12 10:10:30 Europe/Madrid');
select private.close_stale_plays();
select ok(pg_temp.completed('beto'), 'la partida con la tercera pregunta caducada se cierra en el momento');
select is(
  (select total_points from public.plays where user_id = pg_temp.uid('beto') and challenge_date = '2030-03-12'),
  4,
  'con los puntos de sus preguntas cerradas'
);
select ok(not pg_temp.completed('carla'), 'una partida en curso no se toca');
select ok(
  (select closed_at is null from public.question_attempts qa
     join public.plays p on p.id = qa.play_id
    where p.user_id = pg_temp.uid('carla')),
  'y su pregunta sigue abierta'
);
select ok(not pg_temp.completed('ana'), 'la partida con dos preguntas cerradas no se cierra durante su día');

select pg_temp.at('2030-03-13 09:10 Europe/Madrid');
select private.close_stale_plays();
select ok(not pg_temp.completed('ana'), 'ni durante el margen de 15 minutos del día siguiente');

select pg_temp.at('2030-03-13 09:15:30 Europe/Madrid');
select private.close_stale_plays();
select ok(pg_temp.completed('ana'), 'pasadas las 09:15 del día siguiente se cierra');
select is(
  (select total_points from public.plays where user_id = pg_temp.uid('ana') and challenge_date = '2030-03-12'),
  11,
  'con los puntos de las dos preguntas cerradas'
);

select is(
  (select schedule from cron.job where jobname = 'close-stale-plays'),
  '*/15 * * * *',
  'el trabajo de pg_cron se ejecuta cada 15 minutos'
);

select * from finish();
rollback;
