-- Clasificaciones y ranking global (cambio ranking-global, design.md,
-- decisión 3; spec leaderboard). Los cambios de día, semana y mes dependen
-- del reloj del servidor: solo se verifican aquí. Sin nombre no se recibe la
-- clasificación (cambio ranking-solo-con-nombre, design.md, decisión 1).
--
-- Calendario de los datos: 2030-03-11 es lunes; 11 a 14 son los días del
-- helper, y se añade el 2030-02-20 para el histórico.
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);
\ir helpers/game.psql

insert into public.days (challenge_date, number) values ('2030-02-20', 20);

create function pg_temp.login_id(p_uid uuid) returns void
language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims',
                    json_build_object('sub', p_uid, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true)
$$;

-- Partida terminada insertada directamente (como postgres).
create function pg_temp.done(p_uid uuid, p_date date, p_points integer) returns void
language sql as $$
  insert into public.plays (user_id, challenge_date, started_at, completed_at, total_points)
  values (p_uid, p_date, (p_date + time '10:00') at time zone 'Europe/Madrid',
          (p_date + time '10:05') at time zone 'Europe/Madrid', p_points)
$$;

-- Límites de los periodos -------------------------------------------------------
select pg_temp.at('2030-03-13 10:00 Europe/Madrid');
select is((select row(from_date, to_date)::text from private.period_bounds('day')),
          '(2030-03-13,2030-03-13)', 'day: el día de juego actual');
select is((select row(from_date, to_date)::text from private.period_bounds('week')),
          '(2030-03-11,2030-03-13)', 'week: un miércoles va de lunes a miércoles');
select is((select row(from_date, to_date)::text from private.period_bounds('month')),
          '(2030-03-01,2030-03-13)', 'month: desde el día 1');
select is((select row(from_date, to_date)::text from private.period_bounds('all')),
          '(,2030-03-13)', 'all: sin límite inferior');
select pg_temp.at('2030-03-11 08:59 Europe/Madrid');
select is((select row(from_date, to_date)::text from private.period_bounds('week')),
          '(2030-03-04,2030-03-10)', 'el lunes a las 08:59 sigue en la semana anterior');
select pg_temp.at('2030-04-01 08:59 Europe/Madrid');
select is((select row(from_date, to_date)::text from private.period_bounds('month')),
          '(2030-03-01,2030-03-31)', 'el día 1 a las 08:59 sigue en el mes anterior');
select pg_temp.at('2030-04-01 09:00 Europe/Madrid');
select is((select row(from_date, to_date)::text from private.period_bounds('month')),
          '(2030-04-01,2030-04-01)', 'a las 09:00 del día 1 empieza el mes nuevo');
select throws_ok($$select private.period_bounds('year')$$, '22023', 'invalid_period',
                 'un periodo desconocido da invalid_period');

-- Datos ---------------------------------------------------------------------------
-- ana "Lucía": 20 (día 13), 25 (día 12), 40 (día 11), 100 (febrero)
-- beto "David": 30 (día 13) · carla "Marta": 30 (día 13) y la primera
-- pregunta del día 12 cerrada con 10 puntos, sin terminar la partida
-- dani: 90 (día 13), sin nombre
insert into auth.users (id) values ('d0000000-0000-0000-0000-00000000000d');

select pg_temp.login('carla');
select pg_temp.play_question(1, '2030-03-12 10:00 Europe/Madrid', array['Dedal']);

select pg_temp.as_admin();
select pg_temp.done(pg_temp.uid('ana'), '2030-03-13', 20);
select pg_temp.done(pg_temp.uid('ana'), '2030-03-12', 25);
select pg_temp.done(pg_temp.uid('ana'), '2030-03-11', 40);
select pg_temp.done(pg_temp.uid('ana'), '2030-02-20', 100);
select pg_temp.done(pg_temp.uid('beto'), '2030-03-13', 30);
select pg_temp.done(pg_temp.uid('carla'), '2030-03-13', 30);
select pg_temp.done('d0000000-0000-0000-0000-00000000000d', '2030-03-13', 90);
insert into public.profiles (user_id, username) values
  (pg_temp.uid('ana'), 'Lucía'), (pg_temp.uid('beto'), 'David'), (pg_temp.uid('carla'), 'Marta');

select pg_temp.at('2030-03-13 10:00 Europe/Madrid');

-- Sin sesión ----------------------------------------------------------------------
select pg_temp.logout();
select throws_ok($$select public.get_ranking('day')$$, '42501', null, 'anon no puede ver el ranking');

-- Hoy -----------------------------------------------------------------------------
select pg_temp.login('ana');
select throws_ok($$select public.get_ranking('year')$$, '22023', 'invalid_period',
                 'get_ranking rechaza un periodo desconocido');
select public.get_ranking('day') as r \gset
select is(
  (:'r'::jsonb) -> 'rows',
  '[{"position": 1, "name": "David", "points": 30, "me": false},
    {"position": 1, "name": "Marta", "points": 30, "me": false},
    {"position": 3, "name": "Lucía", "points": 20, "me": true}]'::jsonb,
  'hoy: empate 1, 1, 3 con orden alfabético, y la fila propia marcada'
);
select is(((:'r'::jsonb) ->> 'total')::integer, 3, 'el jugador sin nombre no cuenta en el total');
select is((:'r'::jsonb) -> 'me', '{"position": 3, "name": "Lucía", "points": 20}'::jsonb,
          'me lleva la posición y los puntos propios');
select is(((:'r'::jsonb) ->> 'has_name')::boolean, true, 'has_name es true con nombre');
select is(
  ((:'r'::jsonb) - 'rows' - 'me' - 'total' - 'has_name'),
  '{"period": "day", "from": "2030-03-13", "to": "2030-03-13"}'::jsonb,
  'devuelve el periodo y sus límites'
);
select is(
  (select array_agg(distinct k order by k)
     from jsonb_array_elements((:'r'::jsonb) -> 'rows') as row_, jsonb_object_keys(row_) as k),
  array['me', 'name', 'points', 'position'],
  'las filas no llevan respuestas ni identificadores de jugador'
);

-- Semana, mes e histórico -----------------------------------------------------------
select is(
  public.get_ranking('week') -> 'rows',
  '[{"position": 1, "name": "Lucía", "points": 85, "me": true},
    {"position": 2, "name": "David", "points": 30, "me": false},
    {"position": 2, "name": "Marta", "points": 30, "me": false}]'::jsonb,
  'semana: suma lunes a miércoles; la partida a medias de Marta no cuenta'
);
select is((public.get_ranking('month') #>> '{me,points}')::integer, 85, 'mes: no cuenta febrero');
select is((public.get_ranking('all') #>> '{me,points}')::integer, 185, 'histórico: todas las partidas');

-- Jugador sin nombre ---------------------------------------------------------------
select pg_temp.login_id('d0000000-0000-0000-0000-00000000000d');
select public.get_ranking('day') as r \gset
select is((:'r'::jsonb) -> 'me', 'null'::jsonb, 'sin nombre, no tiene fila propia');
select is(((:'r'::jsonb) ->> 'has_name')::boolean, false, 'has_name es false sin nombre');
select is((:'r'::jsonb) - 'period' - 'from' - 'to',
          '{"total": 0, "has_name": false, "rows": [], "me": null}'::jsonb,
          'sin nombre, hoy: ni filas, ni total, ni posición, aunque haya jugadores con nombre');
select is(public.get_ranking('week') - 'period' - 'from' - 'to',
          '{"total": 0, "has_name": false, "rows": [], "me": null}'::jsonb,
          'sin nombre, semana: lo mismo');
select is(public.get_ranking('month') - 'period' - 'from' - 'to',
          '{"total": 0, "has_name": false, "rows": [], "me": null}'::jsonb,
          'sin nombre, mes: lo mismo');
select is(public.get_ranking('all') - 'period' - 'from' - 'to',
          '{"total": 0, "has_name": false, "rows": [], "me": null}'::jsonb,
          'sin nombre, histórico: lo mismo');
select is((:'r'::jsonb) - 'rows' - 'me' - 'total' - 'has_name',
          '{"period": "day", "from": "2030-03-13", "to": "2030-03-13"}'::jsonb,
          'sin nombre, devuelve igualmente el periodo y sus límites');
select throws_ok($$select public.get_ranking('year')$$, '22023', 'invalid_period',
                 'sin nombre también se valida el periodo');
select is(public.set_username('Dani') ->> 'status', 'ok', 'dani se pone nombre');
select is(public.get_ranking('day') -> 'me', '{"position": 1, "name": "Dani", "points": 90}'::jsonb,
          'al ponerse nombre aparece con sus partidas de antes');
select pg_temp.at('2030-03-13 10:01:10 Europe/Madrid');
select is(public.clear_username() ->> 'status', 'ok', 'dani se quita el nombre');
select is(public.get_ranking('all') - 'period' - 'from' - 'to',
          '{"total": 0, "has_name": false, "rows": [], "me": null}'::jsonb,
          'al quitárselo deja de recibir el ranking');
select pg_temp.login('ana');
select is(public.get_ranking('all') -> 'me', '{"position": 1, "name": "Lucía", "points": 185}'::jsonb,
          'un jugador con nombre sigue recibiendo la clasificación');
select is((public.get_ranking('all') ->> 'total')::integer, 3,
          'y dani, sin nombre, deja de contar en el total');

-- Top 100 ---------------------------------------------------------------------------
-- 102 jugadores con nombre por encima de todos: "Jugador 001" (101 puntos)
-- ... "Jugador 102" (202 puntos).
select pg_temp.as_admin();
create temporary table extra on commit drop as
select gen_random_uuid() as id, i from generate_series(1, 102) as i;
insert into auth.users (id) select id from extra;
insert into public.profiles (user_id, username) select id, format('Jugador %s', lpad(i::text, 3, '0')) from extra;
select pg_temp.done(id, '2030-03-13', 100 + i) from extra;

select pg_temp.login('ana');
select public.get_ranking('day') as r \gset
select is(jsonb_array_length((:'r'::jsonb) -> 'rows'), 100, 'como mucho 100 filas');
select is(((:'r'::jsonb) ->> 'total')::integer, 105, 'el total cuenta a todos los clasificados');
select is((:'r'::jsonb) -> 'me', '{"position": 105, "name": "Lucía", "points": 20}'::jsonb,
          'fuera del top 100, me lleva la posición propia');
select ok(
  not exists (select 1 from jsonb_array_elements((:'r'::jsonb) -> 'rows') as row_ where (row_ ->> 'me')::boolean),
  'y su fila no está entre las 100'
);

select pg_temp.as_admin();
select pg_temp.login_id((select id from extra where i = 102));
select is(
  public.get_ranking('day') #> '{rows,0}',
  '{"position": 1, "name": "Jugador 102", "points": 202, "me": true}'::jsonb,
  'dentro del top 100, la fila propia está en su sitio'
);

select * from finish();
rollback;
