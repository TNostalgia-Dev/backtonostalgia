-- Nombre en el ranking (cambio ranking-global, design.md, decisión 2; specs
-- player-account y platform-security): get_my_profile, set_username y
-- clear_username.
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);
\ir helpers/game.psql

select pg_temp.at('2030-03-12 10:00 Europe/Madrid');

-- Sin sesión ---------------------------------------------------------------------
select pg_temp.logout();
select throws_ok($$select public.get_my_profile()$$, '42501', null, 'anon no puede leer su perfil');
select throws_ok($$select public.set_username('Lucía')$$, '42501', null, 'anon no puede elegir nombre');
select throws_ok($$select public.clear_username()$$, '42501', null, 'anon no puede quitar el nombre');

-- Elegir nombre ------------------------------------------------------------------
select pg_temp.login('ana');
select is(public.get_my_profile(), '{"username": null}'::jsonb, 'sin nombre, el perfil no tiene username');
select is(public.set_username('Lucía'), '{"status": "ok", "username": "Lucía"}'::jsonb, 'elige "Lucía"');
select is(public.get_my_profile() ->> 'username', 'Lucía', 'el perfil devuelve el nombre elegido');
select is(public.set_username('Lucía'), '{"status": "ok", "username": "Lucía"}'::jsonb,
          'guardar el mismo nombre responde ok');
select pg_temp.at('2030-03-12 10:00:10 Europe/Madrid');
select is(public.set_username('Lucía') ->> 'status', 'ok',
          'guardar el mismo nombre no gasta el límite de un cambio por minuto');

-- Formato ------------------------------------------------------------------------
select is(public.set_username('Al') ->> 'status', 'invalid_length', '"Al" es demasiado corto');
select is(public.set_username(repeat('a', 21)) ->> 'status', 'invalid_length', '21 caracteres es demasiado largo');
select is(public.set_username(repeat('a', 101)) ->> 'status', 'invalid_length',
          'más de 100 caracteres se descarta sin procesar');
select is(public.set_username('Lucía<3') ->> 'status', 'invalid_chars', '"<" no está permitido');
select is(public.set_username('...') ->> 'status', 'invalid_chars', 'hace falta al menos una letra o un número');
select is(public.set_username('<script>') ->> 'status', 'invalid_chars', '"<script>" no es un nombre válido');
select is(public.set_username('Lucía 😀') ->> 'status', 'invalid_chars', 'los emojis no están permitidos');
select is(public.set_username('Back.To.Nostalgia') ->> 'status', 'reserved', '"Back.To.Nostalgia" está reservado');
select is(public.set_username('ad min') ->> 'status', 'reserved', '"ad min" está reservado');
select is(public.get_my_profile() ->> 'username', 'Lucía', 'los nombres rechazados no cambian el nombre');

-- Letras de cualquier alfabeto con las clases POSIX (tarea 1.3)
select pg_temp.as_admin();
select is(
  array(select private.check_display_name(n, 20) ->> 'status'
          from unnest(array['Peña', 'Ñandú', 'Müller', 'José_9', 'Ελένη', 'Мария']) as n),
  array['ok', 'ok', 'ok', 'ok', 'ok', 'ok'],
  'admite ñ, tildes, diéresis, "_" y letras de otros alfabetos'
);

-- Unicidad, límite y espacios ----------------------------------------------------
select pg_temp.login('beto');
select is(public.set_username('LUCIA') ->> 'status', 'taken', '"LUCIA" está cogido por "Lucía"');
select is(public.set_username('  Marta   Pérez ') ->> 'username', 'Marta Pérez',
          'quita los espacios de los extremos y reduce los seguidos');
select pg_temp.at('2030-03-12 10:00:40 Europe/Madrid');
select is(public.set_username('Marta') ->> 'status', 'too_many', 'un segundo cambio antes de un minuto se rechaza');
select is(public.get_my_profile() ->> 'username', 'Marta Pérez', 'y conserva el nombre del primer cambio');
select pg_temp.at('2030-03-12 10:01:10 Europe/Madrid');
select is(public.set_username('Marta') ->> 'status', 'ok', 'pasado el minuto, se puede cambiar');

-- Quitar el nombre ---------------------------------------------------------------
select pg_temp.login('ana');
select is(public.clear_username() ->> 'status', 'ok', 'ana se quita el nombre');
select is(public.get_my_profile(), '{"username": null}'::jsonb, 'y se queda sin nombre');

select pg_temp.login('beto');
select is(public.clear_username() ->> 'status', 'too_many', 'quitarlo también está limitado a uno por minuto');

select pg_temp.login('carla');
select is(public.set_username('lucía') ->> 'status', 'ok', 'el nombre que ana ha quitado queda libre para otro');

-- Nombres bloqueados (cambio ranking-solo-con-nombre, design.md, decisión 4) --------
select pg_temp.as_admin();
insert into private.blocked_usernames (name_key, name)
values (private.display_name_reserved_key('Insulto99'), 'Insulto99');
select pg_temp.login('carla');
select is(public.set_username('insulto99') ->> 'status', 'reserved', 'un nombre bloqueado se rechaza como reservado');
select is(public.set_username('Ínsulto.99') ->> 'status', 'reserved', 'también con tildes y puntos');
select is(public.set_username('insulto_99') ->> 'status', 'reserved', 'y con guion bajo');
select is(public.get_my_profile() ->> 'username', 'lucía', 'el nombre bloqueado no cambia el nombre');
select pg_temp.at('2030-03-12 10:03 Europe/Madrid');
select is(public.set_username('Insulto 98') ->> 'status', 'ok', 'un nombre no bloqueado se guarda igual');

select * from finish();
rollback;
