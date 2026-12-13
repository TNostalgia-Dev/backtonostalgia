-- Retirar nombres ofensivos (cambio ranking-solo-con-nombre, design.md,
-- decisiones 3 y 5; specs player-account, platform-security y
-- privacy-compliance): public.admin_block_username, solo para service_role.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);
\ir helpers/game.psql

-- Actúa con la clave secreta (rol service_role).
create function pg_temp.as_service() returns void
language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true),
         set_config('role', 'service_role', true)
$$;

-- Datos: ana "Insulto99", beto "Insulto.99", carla "Marta"; ana termina el
-- día 12 con 30 puntos y crea un grupo.
select pg_temp.at('2030-03-12 10:00 Europe/Madrid');
select pg_temp.login('ana');
select public.set_username('Insulto99');
select public.create_group('Curro', 'Jefa');
select pg_temp.login('beto');
select public.set_username('Insulto.99');
select pg_temp.login('carla');
select public.set_username('Marta');

select pg_temp.as_admin();
insert into public.plays (user_id, challenge_date, started_at, completed_at, total_points)
values (pg_temp.uid('ana'), '2030-03-12', '2030-03-12 10:00 Europe/Madrid',
        '2030-03-12 10:05 Europe/Madrid', 30);

-- Permisos --------------------------------------------------------------------------
select pg_temp.logout();
select throws_ok($$select public.admin_block_username('Marta')$$, '42501', null,
                 'sin sesión no se puede retirar un nombre');
select pg_temp.login('carla');
select throws_ok($$select public.admin_block_username('Marta')$$, '42501', null,
                 'un jugador con sesión no puede retirar un nombre');
select throws_ok($$select * from private.blocked_usernames$$, '42501', null,
                 'un jugador con sesión no puede leer los nombres bloqueados');
select pg_temp.as_admin();
select is((select username from public.profiles where user_id = pg_temp.uid('carla')), 'Marta',
          'los intentos rechazados no cambian ningún nombre');

-- Retirar un nombre en uso ----------------------------------------------------------
select pg_temp.as_service();
select is(public.admin_block_username('Insulto99'),
          '{"status": "ok", "name": "Insulto99", "cleared": 2}'::jsonb,
          'bloquea el nombre y se lo quita a quien lo tiene y a su variante');
select pg_temp.as_admin();
select is(
  (select array_agg(username order by user_id) from public.profiles
    where user_id in (pg_temp.uid('ana'), pg_temp.uid('beto'))),
  array[null, null]::text[],
  'ana y beto se quedan sin nombre'
);
select is((select username from public.profiles where user_id = pg_temp.uid('carla')), 'Marta',
          'carla, con otro nombre, no cambia');
select is((select count(*)::integer from public.plays where user_id = pg_temp.uid('ana')), 1,
          'ana conserva sus partidas');
select is((select count(*)::integer from public.group_members where user_id = pg_temp.uid('ana')), 1,
          'y sus grupos');

select pg_temp.login('carla');
select is(public.get_ranking('day') -> 'rows', '[]'::jsonb,
          'ana, la única con partida hoy, deja de aparecer en el ranking global');

-- Volver a ponérselo (pasado el minuto de su último cambio) --------------------------
select pg_temp.at('2030-03-12 10:02 Europe/Madrid');
select pg_temp.login('ana');
select is(public.set_username('insulto99') ->> 'status', 'reserved',
          'ana no puede volver a ponerse el nombre bloqueado');
select is(public.set_username('Ana Nueva') ->> 'status', 'ok',
          'pero sí otro, al momento');

-- Repetir, nombres sin dueño e inválidos ---------------------------------------------
select pg_temp.as_service();
select is(public.admin_block_username('insulto99'),
          '{"status": "ok", "name": "insulto99", "cleared": 0}'::jsonb,
          'repetirlo no cambia nada y devuelve cleared 0');
select is(public.admin_block_username('Nadie Lo Usa') ->> 'cleared', '0',
          'un nombre que nadie usa queda bloqueado con cleared 0');
select is(public.admin_block_username('<script>'), '{"status": "invalid"}'::jsonb,
          'un texto no válido no bloquea nada');

-- Sin datos del jugador --------------------------------------------------------------
select pg_temp.as_admin();
select is(
  (select array_agg(column_name::text order by column_name::text)
     from information_schema.columns
    where table_schema = 'private' and table_name = 'blocked_usernames'),
  array['blocked_at', 'name', 'name_key'],
  'la lista de bloqueados solo guarda el nombre y la fecha'
);
delete from auth.users where id = pg_temp.uid('ana');
select is(
  (select array_agg(name order by name) from private.blocked_usernames),
  array['Insulto99', 'Nadie Lo Usa'],
  'borrar la cuenta no desbloquea el nombre'
);

select * from finish();
rollback;
