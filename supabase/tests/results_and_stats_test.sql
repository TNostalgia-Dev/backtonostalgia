-- 3.7 get_day_results (desglose y porcentajes por respuesta) y get_my_stats
-- (rachas y estadísticas).
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);
\ir helpers/game.psql

-- ana: día 11 (1 punto) y día 12 (12 puntos)
select pg_temp.login('ana');
select pg_temp.play_question(1, '2030-03-11 10:00 Europe/Madrid', array['Móvil']);
select pg_temp.play_question(2, '2030-03-11 10:01 Europe/Madrid', array[]::text[]);
select pg_temp.play_question(3, '2030-03-11 10:02 Europe/Madrid', array[]::text[]);
select pg_temp.play_question(1, '2030-03-12 10:00 Europe/Madrid', array['Móvil', 'Dedal']);
select pg_temp.play_question(2, '2030-03-12 10:01 Europe/Madrid', array['Llave']);
select pg_temp.play_question(3, '2030-03-12 10:02 Europe/Madrid', array[]::text[]);

-- beto y carla solo juegan la primera pregunta del día 12
select pg_temp.login('beto');
select pg_temp.play_question(1, '2030-03-12 10:00 Europe/Madrid', array['Móvil']);
select pg_temp.login('carla');
select pg_temp.play_question(1, '2030-03-12 10:00 Europe/Madrid', array['Llave']);

-- Resultados del día -------------------------------------------------------------
select pg_temp.logout();
select throws_ok($$select public.get_day_results()$$, '42501', null, 'anon no puede ver resultados');
select throws_ok($$select public.get_my_stats()$$, '42501', null, 'anon no puede ver estadísticas');

select pg_temp.login('ana');
select pg_temp.at('2030-03-12 11:00 Europe/Madrid');
select public.get_day_results() as r \gset

select is((:'r'::jsonb) ->> 'challenge_date', '2030-03-12', 'sin fecha, devuelve el día de hoy');
select is(((:'r'::jsonb) ->> 'number')::integer, 2, 'con el número del reto');
select is(((:'r'::jsonb) ->> 'total_points')::integer, 12, 'y la puntuación total');
select is(((:'r'::jsonb) ->> 'provisional')::boolean, true, 'los porcentajes son provisionales con el día abierto');
select is(
  (:'r'::jsonb) #> '{questions,0,answers}',
  '[{"label": "Dedal", "tier": "reliquia", "points": 10, "percent": 33},
    {"label": "Móvil", "tier": "siempre", "points": 1, "percent": 67}]'::jsonb,
  'cada respuesta lleva su rareza y el % de jugadores que cerraron la pregunta y la dieron'
);
select is(((:'r'::jsonb) #>> '{questions,0,points}')::integer, 11, 'desglose de puntos por pregunta');
select is((:'r'::jsonb) #>> '{questions,0,reliquia}', 'Dedal', 'indica la Reliquia de cada pregunta');
select is(((:'r'::jsonb) #>> '{questions,1,answers,0,percent}')::integer, 100,
          'el % se calcula sobre quienes cerraron esa pregunta');
select is(jsonb_array_length((:'r'::jsonb) -> 'questions'), 3, 'incluye las tres preguntas');

select pg_temp.at('2030-03-13 10:00 Europe/Madrid');
select is((public.get_day_results('2030-03-12') ->> 'provisional')::boolean, false,
          'cerrado el día, los porcentajes son definitivos');

select pg_temp.login('carla');
select is(public.get_day_results('2030-03-11'), null, 'null si el jugador no jugó ese día');

select pg_temp.login('beto');
select pg_temp.at('2030-03-12 11:00 Europe/Madrid');
select is(jsonb_array_length(public.get_day_results() -> 'questions'), 1,
          'con la partida a medias, solo muestra las preguntas cerradas');

-- Estadísticas -------------------------------------------------------------------
select pg_temp.login('ana');
select pg_temp.at('2030-03-12 11:00 Europe/Madrid');
select public.get_my_stats() as s \gset

select is(((:'s'::jsonb) ->> 'days_played')::integer, 2, 'días jugados');
select is(((:'s'::jsonb) ->> 'average_points')::numeric, 6.5, 'puntuación media');
select is(((:'s'::jsonb) ->> 'best_points')::integer, 12, 'mejor puntuación');
select is((:'s'::jsonb) ->> 'best_date', '2030-03-12', 'fecha de la mejor puntuación');
select is(((:'s'::jsonb) ->> 'furthest_year')::integer, 2018, 'año más lejano (2030 - 12)');
select is(((:'s'::jsonb) ->> 'current_streak')::integer, 2, 'racha continuada de dos días');
select is((:'s'::jsonb) -> 'found_by_tier',
          '{"siempre": 3, "ayer": 0, "retro": 0, "vintage": 0, "reliquia": 1}'::jsonb,
          'respuestas encontradas de cada rareza');

-- Racha rota: no juega el 13 y juega el 14
select pg_temp.play_question(1, '2030-03-14 10:00 Europe/Madrid', array['Pañuelo']);
select pg_temp.play_question(2, '2030-03-14 10:01 Europe/Madrid', array[]::text[]);
select pg_temp.play_question(3, '2030-03-14 10:02 Europe/Madrid', array[]::text[]);
select public.get_my_stats() as s2 \gset
select is(((:'s2'::jsonb) ->> 'current_streak')::integer, 1, 'tras un día sin jugar, la racha vuelve a 1');
select is(((:'s2'::jsonb) ->> 'best_streak')::integer, 2, 'y la mejor racha no cambia');

select pg_temp.login('beto');
select is(public.get_my_stats() ->> 'days_played', '1',
          'una partida abandonada cuenta como jugada al pasar su plazo, con 0 en las preguntas no iniciadas');

select * from finish();
rollback;
