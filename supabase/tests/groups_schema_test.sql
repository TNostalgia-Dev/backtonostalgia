-- Tablas de grupos y trigger de traspaso (cambio grupos, design.md,
-- decisiones 1 y 2). Todo como postgres, insertando directamente.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);
\ir helpers/game.psql

insert into auth.users (id) values
  ('d0000000-0000-0000-0000-00000000000d'),
  ('e0000000-0000-0000-0000-00000000000e');

create function pg_temp.dani() returns uuid language sql immutable
as $$ select 'd0000000-0000-0000-0000-00000000000d'::uuid $$;
create function pg_temp.eva() returns uuid language sql immutable
as $$ select 'e0000000-0000-0000-0000-00000000000e'::uuid $$;

create function pg_temp.new_group(p_name text, p_code text) returns bigint
language sql as $$
  insert into public.groups (name, code) values (p_name, p_code) returning id
$$;

create function pg_temp.add(p_group bigint, p_uid uuid, p_nick text, p_admin boolean,
                            p_joined timestamptz) returns bigint
language sql as $$
  insert into public.group_members (group_id, user_id, nickname, is_admin, joined_at)
  values (p_group, p_uid, p_nick, p_admin, p_joined) returning id
$$;

create function pg_temp.admin_of(p_group bigint) returns uuid
language sql as $$
  select user_id from public.group_members where group_id = p_group and is_admin
$$;

-- Código ----------------------------------------------------------------------------
select lives_ok($$select pg_temp.new_group('Curro', 'ABCDEF')$$, 'un código de 6 letras válidas');
select throws_ok($$select pg_temp.new_group('Malo', 'ABCDEI')$$, '23514', null,
                 'un código con I no se admite');
select throws_ok($$select pg_temp.new_group('Malo', 'abcdef')$$, '23514', null,
                 'un código en minúsculas no se admite');
select throws_ok($$select pg_temp.new_group('Malo', 'ABCDE')$$, '23514', null,
                 'un código de 5 letras no se admite');
select throws_ok($$select pg_temp.new_group('Malo', 'ABCDEF')$$, '23505', null,
                 'dos grupos no pueden tener el mismo código');

-- Nombres y administrador -----------------------------------------------------------
create temporary table g as
select pg_temp.new_group('Familia', 'BCDEFG') as familia,
       (select id from public.groups where code = 'ABCDEF') as curro;
grant select on g to public;

select lives_ok($$select pg_temp.add((select curro from g), pg_temp.uid('ana'), 'Lucía', true,
                                     '2030-03-11 10:00 Europe/Madrid')$$,
                'ana entra en Curro como Lucía y administradora');
select throws_ok($$select pg_temp.add((select curro from g), pg_temp.uid('beto'), 'lucia', false,
                                      '2030-03-11 10:01 Europe/Madrid')$$,
                 '23505', null, '"Lucía" y "lucia" chocan en el mismo grupo');
select lives_ok($$select pg_temp.add((select familia from g), pg_temp.uid('beto'), 'lucia', true,
                                     '2030-03-11 10:01 Europe/Madrid')$$,
                '"lucia" sí puede usarse en otro grupo');
select throws_ok($$select pg_temp.add((select curro from g), pg_temp.uid('carla'), 'Marta', true,
                                      '2030-03-11 10:02 Europe/Madrid')$$,
                 '23505', null, 'un grupo no puede tener dos administradores');

-- Traspaso al salir el administrador ---------------------------------------------------
-- carla entra después que dani, pero con el id menor: cuenta joined_at.
select pg_temp.add((select curro from g), pg_temp.uid('carla'), 'Marta', false,
                   '2030-03-11 12:00 Europe/Madrid');
select pg_temp.add((select curro from g), pg_temp.dani(), 'Dani', false,
                   '2030-03-11 11:00 Europe/Madrid');
select pg_temp.add((select curro from g), pg_temp.eva(), 'Eva', false,
                   '2030-03-11 13:00 Europe/Madrid');

delete from public.group_members
 where group_id = (select curro from g) and user_id = pg_temp.uid('ana');
select is(pg_temp.admin_of((select curro from g)), pg_temp.dani(),
          'sale la administradora: pasa al miembro con menor joined_at');

-- Traspaso al borrar la cuenta del administrador ---------------------------------------
delete from auth.users where id = pg_temp.dani();
select is(pg_temp.admin_of((select curro from g)), pg_temp.uid('carla'),
          'borra su cuenta el administrador: pasa al siguiente que entró antes');
select is((select count(*)::integer from public.group_members where user_id = pg_temp.dani()), 0,
          'borrar la cuenta borra sus pertenencias');

-- Expulsiones con el borrado de la cuenta -------------------------------------------------
insert into public.group_bans (group_id, user_id) values ((select curro from g), pg_temp.eva());
delete from public.group_members where user_id = pg_temp.eva();
delete from auth.users where id = pg_temp.eva();
select is((select count(*)::integer from public.group_bans), 0,
          'borrar la cuenta del expulsado borra su expulsión');

-- El último miembro sale ---------------------------------------------------------------
delete from public.group_members where group_id = (select familia from g);
select is((select count(*)::integer from public.groups where id = (select familia from g)), 0,
          'sale el último miembro: el grupo se borra');
select is((select count(*)::integer from public.groups where code = 'BCDEFG'), 0,
          'y su código deja de existir');

-- Borrar un grupo con miembros ------------------------------------------------------------
select lives_ok($$delete from public.groups where id = (select curro from g)$$,
                'borrar un grupo con miembros no falla por el trigger');
select is((select count(*)::integer from public.group_members where group_id = (select curro from g)),
          0, 'y sus miembros se borran con él');

select * from finish();
rollback;
