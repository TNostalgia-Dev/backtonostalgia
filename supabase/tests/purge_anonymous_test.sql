-- Borrado de identidades anónimas inactivas (spec privacy-compliance; cambios
-- endurecer-seguridad, design.md, decisión 7, y cuenta-con-codigo): anónimas,
-- es decir, sin código de cuenta, creadas hace más de 365 días y sin ninguna
-- partida empezada en los últimos 365 días.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);
\ir helpers/game.psql

-- Hoy es el 2031-03-13 a las 10:00 (Madrid): el corte es el 2030-03-13 10:00.
select pg_temp.at('2031-03-13 10:00 Europe/Madrid');

insert into auth.users (id, email, is_anonymous, created_at) values
  -- anónima, creada hace más de un año y sin partidas: se borra
  ('10000000-0000-0000-0000-000000000001', null, true, '2030-03-01 10:00+01'),
  -- anónima, creada hace 400 días, última partida hace 367: se borra
  ('10000000-0000-0000-0000-000000000002', null, true, '2030-02-06 10:00+01'),
  -- anónima, creada hace más de un año, partida hace 364 días: se conserva
  ('10000000-0000-0000-0000-000000000003', null, true, '2030-01-01 10:00+01'),
  -- anónima, creada hace 300 días: se conserva
  ('10000000-0000-0000-0000-000000000004', null, true, '2030-05-17 10:00+02'),
  -- con código de cuenta (email sintético), 800 días sin jugar: se conserva
  ('10000000-0000-0000-0000-000000000005', 'k3p7qx@cuentas.backtonostalgia.invalid', false, '2029-01-01 10:00+01');

insert into public.plays (user_id, challenge_date, started_at) values
  ('10000000-0000-0000-0000-000000000002', '2030-03-11', '2030-03-11 10:00 Europe/Madrid'),
  ('10000000-0000-0000-0000-000000000003', '2030-03-14', '2030-03-14 10:00 Europe/Madrid');

-- Un intento con una respuesta de la partida que se borrará
insert into public.question_attempts (play_id, question_id, reading_ends_at, ends_at)
select p.id, q.id, p.started_at + interval '3 seconds', p.started_at + interval '63 seconds'
  from public.plays p
  join public.questions q on q.challenge_date = p.challenge_date and q.position = 1
 where p.user_id = '10000000-0000-0000-0000-000000000002';

insert into public.submissions (attempt_id, answer_id)
select qa.id, a.id
  from public.question_attempts qa
  join public.plays p on p.id = qa.play_id
  join public.answers a on a.question_id = qa.question_id and a.label = 'Móvil'
 where p.user_id = '10000000-0000-0000-0000-000000000002';

select is(private.purge_inactive_anonymous_users(), 2, 'borra las dos identidades anónimas inactivas');

select ok(not exists (select 1 from auth.users where id = '10000000-0000-0000-0000-000000000001'),
          'borra la anónima sin partidas creada hace más de 365 días');
select ok(not exists (select 1 from auth.users where id = '10000000-0000-0000-0000-000000000002'),
          'borra la anónima cuya última partida tiene más de 365 días');
select is((select count(*)::integer
             from public.submissions s
             join public.question_attempts qa on qa.id = s.attempt_id
             join public.plays p on p.id = qa.play_id
            where p.user_id = '10000000-0000-0000-0000-000000000002'), 0,
          'y con ella sus partidas, intentos y respuestas');
select ok(not exists (select 1 from public.plays where user_id = '10000000-0000-0000-0000-000000000002'),
          'no quedan partidas de la identidad borrada');
select ok(exists (select 1 from auth.users where id = '10000000-0000-0000-0000-000000000003'),
          'conserva la anónima con una partida hace 364 días');
select ok(exists (select 1 from auth.users where id = '10000000-0000-0000-0000-000000000004'),
          'conserva la anónima creada hace 300 días');
select ok(exists (select 1 from auth.users where id = '10000000-0000-0000-0000-000000000005'),
          'conserva la identidad con código de cuenta aunque lleve años sin jugar');

select is(private.purge_inactive_anonymous_users(), 0, 'una segunda pasada no borra nada');

select is(
  (select schedule from cron.job where jobname = 'purge-inactive-anonymous-users'),
  '30 3 * * *',
  'el borrado está programado cada día a las 03:30 UTC'
);

select * from finish();
rollback;
