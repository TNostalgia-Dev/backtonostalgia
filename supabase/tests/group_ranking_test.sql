-- Ranking del grupo y respuestas de los miembros (cambio grupos, design.md,
-- decisiones 5 y 6; specs leaderboard y player-groups). El cambio de día
-- depende del reloj del servidor: solo se verifica aquí.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);
\ir helpers/game.psql

insert into public.days (challenge_date, number) values ('2030-02-20', 20);
insert into auth.users (id) values ('d0000000-0000-0000-0000-00000000000d');

create function pg_temp.dani() returns uuid language sql immutable
as $$ select 'd0000000-0000-0000-0000-00000000000d'::uuid $$;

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

-- Filas del ranking como texto: "posición nombre puntos".
create function pg_temp.rows(p_ranking jsonb) returns text[]
language sql as $$
  select coalesce(array_agg(format('%s %s %s', r ->> 'position', r ->> 'name', r ->> 'points')
                            order by ord), '{}')
    from jsonb_array_elements(p_ranking -> 'rows') with ordinality as e(r, ord)
$$;

create temporary table saved (key text primary key, value bigint);
grant all on saved to public;
create function pg_temp.keep(p_key text, p_value bigint) returns bigint
language sql as $$
  insert into saved values (p_key, p_value)
  on conflict (key) do update set value = excluded.value
  returning value
$$;
create function pg_temp.got(p_key text) returns bigint
language sql as $$ select value from saved where key = p_key $$;
create function pg_temp.member(p_nickname text) returns bigint
language sql as $$
  select (m ->> 'member_id')::bigint
    from jsonb_array_elements(public.get_group(pg_temp.got('curro')) -> 'members') as m
   where m ->> 'nickname' = p_nickname
$$;

-- Datos: ana "Jefazo" con nombre global "Lucía"; beto "Beto" sin nombre global;
-- dani "Dani" entra hoy con historial de febrero; carla no es miembro.
select pg_temp.at('2030-03-13 10:00 Europe/Madrid');
select pg_temp.done(pg_temp.uid('ana'), '2030-03-11', 40);
select pg_temp.done(pg_temp.uid('beto'), '2030-03-12', 25);
select pg_temp.done(pg_temp.dani(), '2030-02-20', 100);
select pg_temp.done(pg_temp.uid('carla'), '2030-03-11', 500);

select pg_temp.login('carla');
select public.set_username('Marta');
select pg_temp.login('ana');
select public.set_username('Lucía');
select pg_temp.keep('curro', (public.create_group('Curro', 'Jefazo') ->> 'group_id')::bigint);
select pg_temp.keep('otro', (public.create_group('Otro', 'Ana') ->> 'group_id')::bigint);

select pg_temp.as_admin();
create temporary table code_store as select code from public.groups where id = pg_temp.got('curro');
grant select on code_store to public;
select pg_temp.login('beto');
select public.join_group((select code from code_store), 'Beto');
select pg_temp.login_id(pg_temp.dani());
select public.join_group((select code from code_store), 'Dani');

-- Ranking del grupo ----------------------------------------------------------------------
select pg_temp.login('ana');
select is(pg_temp.rows(public.get_group_ranking(pg_temp.got('curro'), 'all')),
          array['1 Dani 100', '2 Jefazo 40', '3 Beto 25'],
          'histórico: solo los miembros, con su nombre en el grupo y su historial anterior');
select is(pg_temp.rows(public.get_group_ranking(pg_temp.got('curro'), 'week')),
          array['1 Jefazo 40', '2 Beto 25'], 'semana: Beto aparece sin nombre global');
select is(public.get_group_ranking(pg_temp.got('curro'), 'all') -> 'me',
          jsonb_build_object('position', 2, 'name', 'Jefazo', 'points', 40,
                             'id', pg_temp.member('Jefazo')),
          'me lleva el nombre en el grupo y el id de la pertenencia');
select ok(public.get_group_ranking(pg_temp.got('curro'), 'all')::text !~ '[0-9a-f]{8}-[0-9a-f]{4}-',
          'sin ningún uuid de los jugadores');
select is((select array_agg((r ->> 'id')::bigint order by r ->> 'name')
             from jsonb_array_elements(public.get_group_ranking(pg_temp.got('curro'), 'all') -> 'rows') r),
          array[pg_temp.member('Beto'), pg_temp.member('Dani'), pg_temp.member('Jefazo')],
          'cada fila lleva el id de la pertenencia');

-- Sin nombre global, el ranking del grupo se ve igual (cambio
-- ranking-solo-con-nombre: solo el global exige nombre).
select pg_temp.login('beto');
select is(pg_temp.rows(public.get_group_ranking(pg_temp.got('curro'), 'all')),
          array['1 Dani 100', '2 Jefazo 40', '3 Beto 25'],
          'un miembro sin nombre global recibe las filas de su grupo');
select is(public.get_ranking('all') -> 'rows', '[]'::jsonb,
          'y no recibe las del ranking global');

select pg_temp.as_admin();
select pg_temp.done(pg_temp.uid('beto'), '2030-03-11', 15);
select pg_temp.login('ana');
select is(pg_temp.rows(public.get_group_ranking(pg_temp.got('curro'), 'week')),
          array['1 Beto 40', '1 Jefazo 40'], 'un empate comparte posición');
select pg_temp.as_admin();
select pg_temp.done(pg_temp.dani(), '2030-03-12', 30);
select pg_temp.login('ana');
select is(pg_temp.rows(public.get_group_ranking(pg_temp.got('curro'), 'week')),
          array['1 Beto 40', '1 Jefazo 40', '3 Dani 30'], 'tras dos empatados en la 1 viene la 3');

select pg_temp.login('carla');
select throws_ok(format('select public.get_group_ranking(%s, %L)', pg_temp.got('curro'), 'all'),
                 '42501', 'not_a_member', 'quien no es miembro recibe not_a_member');

select pg_temp.login('ana');
select is(public.expel_member(pg_temp.got('curro'), pg_temp.member('Dani')), '{"status": "ok"}',
          'ana expulsa a Dani');
select pg_temp.login('beto');
select public.leave_group(pg_temp.got('curro'));
select pg_temp.login('ana');
select is(pg_temp.rows(public.get_group_ranking(pg_temp.got('curro'), 'all')),
          array['1 Jefazo 40'], 'el expulsado y quien sale desaparecen');

-- Respuestas de los miembros ----------------------------------------------------------------
-- beto vuelve como "Beto" y juega hoy; ana aún no.
select pg_temp.login('beto');
select public.join_group((select code from code_store), 'Beto');
select pg_temp.play_question(1, '2030-03-13 10:00 Europe/Madrid', array['Dedal', 'Móvil']);
select pg_temp.play_question(2, '2030-03-13 10:02 Europe/Madrid', array['Pañuelo']);
select pg_temp.play_question(3, '2030-03-13 10:04 Europe/Madrid', array[]::text[]);

select pg_temp.at('2030-03-13 10:30 Europe/Madrid');
select pg_temp.login('ana');
select is(public.get_member_answers(pg_temp.got('curro'), pg_temp.member('Beto')),
          '{"status": "locked"}', 'sin haber terminado hoy: locked y ninguna respuesta');

select pg_temp.play_question(1, '2030-03-13 10:40 Europe/Madrid', array['Llave']);
select pg_temp.play_question(2, '2030-03-13 10:42 Europe/Madrid', array[]::text[]);
select pg_temp.play_question(3, '2030-03-13 10:44 Europe/Madrid', array[]::text[]);
select pg_temp.at('2030-03-13 11:00 Europe/Madrid');
select is(public.get_member_answers(pg_temp.got('curro'), pg_temp.member('Beto')),
          jsonb_build_object('status', 'ok', 'questions', jsonb_build_array(
            jsonb_build_object('position', 1, 'prompt', 'Día 13 · P1', 'points', 11, 'answers',
              jsonb_build_array(
                jsonb_build_object('label', 'Dedal', 'tier', 'reliquia', 'points', 10),
                jsonb_build_object('label', 'Móvil', 'tier', 'siempre', 'points', 1))),
            jsonb_build_object('position', 2, 'prompt', 'Día 13 · P2', 'points', 5, 'answers',
              jsonb_build_array(jsonb_build_object('label', 'Pañuelo', 'tier', 'vintage', 'points', 5))),
            jsonb_build_object('position', 3, 'prompt', 'Día 13 · P3', 'points', 0,
                               'answers', '[]'::jsonb))),
          'tras terminar, ve las respuestas de Beto en orden, con rareza y puntos, sin % ni Reliquia');

select pg_temp.as_admin();
insert into public.group_members (group_id, user_id, nickname)
values (pg_temp.got('curro'), pg_temp.uid('carla'), 'Marta');
select pg_temp.login('ana');
select is(public.get_member_answers(pg_temp.got('curro'), pg_temp.member('Marta')),
          '{"status": "not_played"}', 'un miembro que no ha terminado hoy da not_played');

select pg_temp.keep('otro_ana', (public.get_group(pg_temp.got('otro')) -> 'me' ->> 'member_id')::bigint);
select throws_ok(format('select public.get_member_answers(%s, %s)', pg_temp.got('curro'),
                        pg_temp.got('otro_ana')),
                 '22023', 'member_not_found', 'un miembro de otro grupo da error');
select pg_temp.login('carla');
select throws_ok(format('select public.get_member_answers(%s, %s)', pg_temp.got('otro'),
                        pg_temp.got('otro_ana')),
                 '42501', 'not_a_member', 'quien no es miembro del grupo recibe not_a_member');

select pg_temp.at('2030-03-14 08:59 Europe/Madrid');
select pg_temp.login('ana');
select is(public.get_member_answers(pg_temp.got('curro'), pg_temp.member('Beto')) ->> 'status',
          'ok', 'a las 08:59 del día siguiente aún se ven');
select pg_temp.at('2030-03-14 09:00 Europe/Madrid');
select is(public.get_member_answers(pg_temp.got('curro'), pg_temp.member('Beto')),
          '{"status": "locked"}', 'a las 09:00 del día siguiente ya no se ven las del día anterior');

select * from finish();
rollback;
