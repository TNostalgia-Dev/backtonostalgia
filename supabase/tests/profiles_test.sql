-- Tabla de nombres del ranking (cambio ranking-global, design.md, decisión 1;
-- spec player-account): unicidad sin mayúsculas ni tildes, ñ distinta de n,
-- perfiles sin nombre y borrado con la cuenta.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);
\ir helpers/game.psql

select has_table('public', 'profiles', 'existe la tabla de nombres del ranking');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'profiles tiene RLS activado'
);

insert into public.profiles (user_id, username) values (pg_temp.uid('ana'), 'Dávid');

select throws_ok(
  $$insert into public.profiles (user_id, username) values (pg_temp.uid('beto'), 'david')$$,
  '23505', null,
  '"Dávid" y "david" son el mismo nombre'
);

select lives_ok(
  $$insert into public.profiles (user_id, username) values (pg_temp.uid('beto'), 'Peña')$$,
  'se puede guardar "Peña"'
);
select lives_ok(
  $$insert into public.profiles (user_id, username) values (pg_temp.uid('carla'), 'Pena')$$,
  '"Pena" no choca con "Peña": la ñ es distinta de la n'
);

update public.profiles set username = null where user_id in (pg_temp.uid('ana'), pg_temp.uid('beto'));
select is(
  (select count(*)::integer from public.profiles where username is null),
  2,
  'varios perfiles sin nombre conviven'
);

delete from auth.users where id = pg_temp.uid('carla');
select is(
  (select count(*)::integer from public.profiles where user_id = pg_temp.uid('carla')),
  0,
  'borrar la cuenta borra su perfil'
);

select * from finish();
rollback;
