-- Funciones de los grupos (cambio grupos, design.md, decisiones 3 y 4; specs
-- player-groups y platform-security). El límite de intentos depende del reloj
-- del servidor: solo se verifica aquí.
begin;
create extension if not exists pgtap with schema extensions;
select plan(51);
\ir helpers/game.psql

-- Jugadores extra: dani (límite de intentos) y 49 de relleno para llenar un grupo.
insert into auth.users (id) values ('d0000000-0000-0000-0000-00000000000d');
insert into auth.users (id)
select ('f0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid
  from generate_series(1, 49) as i;

create function pg_temp.login_id(p_uid uuid) returns void
language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims',
                    json_build_object('sub', p_uid, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true)
$$;

-- Resultados guardados entre pasos (como postgres, la tabla es de todos).
create temporary table saved (key text primary key, value jsonb);
grant all on saved to public;
create function pg_temp.keep(p_key text, p_value jsonb) returns jsonb
language sql as $$
  insert into saved values (p_key, p_value)
  on conflict (key) do update set value = excluded.value
  returning value
$$;
create function pg_temp.got(p_key text) returns jsonb
language sql as $$ select value from saved where key = p_key $$;
create function pg_temp.gid(p_key text) returns bigint
language sql as $$ select (value ->> 'group_id')::bigint from saved where key = p_key $$;
create function pg_temp.code(p_key text) returns text
language sql as $$ select value ->> 'code' from saved where key = p_key $$;

select pg_temp.at('2030-03-13 10:00 Europe/Madrid');

-- Crear ----------------------------------------------------------------------------------
select pg_temp.login('ana');
select pg_temp.keep('curro', public.create_group('Curro', 'El Jefe'));
select is(pg_temp.got('curro') ->> 'status', 'ok', 'ana crea Curro');
select matches(pg_temp.code('curro'), '^[A-HJKMNP-Z]{6}$',
               'el código tiene 6 letras, sin I, L ni O');
select is(public.create_group('C', 'El Jefe'), '{"status": "invalid_group_name"}',
          'un nombre de grupo de 1 letra no es válido');
select is(public.create_group('Grupo <3', 'El Jefe'), '{"status": "invalid_group_name"}',
          'un nombre de grupo con signos no es válido');
select is(public.create_group('Curro 2', 'Lu'), '{"status": "invalid_length"}',
          'un nombre en el grupo de 2 letras no es válido');
select is(public.create_group('Curro 2', 'Admin'), '{"status": "reserved"}',
          'un nombre reservado no vale en un grupo');

select pg_temp.as_admin();
select is((select row(nickname, is_admin)::text from public.group_members
            where group_id = pg_temp.gid('curro') and user_id = pg_temp.uid('ana')),
          '("El Jefe",t)', 'la creadora es la administradora');

select pg_temp.login('ana');
select is(public.get_my_groups(),
          jsonb_build_array(jsonb_build_object('id', pg_temp.gid('curro'), 'name', 'Curro',
                                               'members', 1, 'nickname', 'El Jefe',
                                               'is_admin', true)),
          'get_my_groups lista Curro con un miembro y su nombre en él');

-- Buscar y unirse ------------------------------------------------------------------------
select pg_temp.login('beto');
select is(public.find_group(lower(substr(pg_temp.code('curro'), 1, 3)) || ' '
                            || lower(substr(pg_temp.code('curro'), 4))),
          '{"status": "ok", "name": "Curro"}',
          'el código en minúsculas y con un espacio encuentra Curro');
select is(public.find_group(substr(pg_temp.code('curro'), 1, 3) || '-'
                            || substr(pg_temp.code('curro'), 4)),
          '{"status": "ok", "name": "Curro"}', 'también con el guion');
select is(public.join_group(pg_temp.code('curro'), 'lucia'), jsonb_build_object('status', 'ok', 'group_id', pg_temp.gid('curro')), 'beto entra en Curro como "lucia"');
select is(public.find_group(pg_temp.code('curro')),
          jsonb_build_object('status', 'member', 'group_id', pg_temp.gid('curro')),
          'quien ya es miembro recibe member con el id del grupo');
select is(public.join_group(pg_temp.code('curro'), 'Otro'),
          jsonb_build_object('status', 'member', 'group_id', pg_temp.gid('curro')),
          'unirse otra vez no duplica la pertenencia');

select pg_temp.login('carla');
select is(public.join_group(pg_temp.code('curro'), 'Lucía'), '{"status": "taken"}',
          '"Lucía" choca con "lucia" en el grupo');
select is(public.join_group(pg_temp.code('curro'), 'Lu'), '{"status": "invalid_length"}',
          'un nombre de 2 letras no deja entrar');
select is(public.join_group(pg_temp.code('curro'), 'Marta'), jsonb_build_object('status', 'ok', 'group_id', pg_temp.gid('curro')), 'carla entra como Marta');

-- Ver el grupo ---------------------------------------------------------------------------
select is(jsonb_array_length(public.get_group(pg_temp.gid('curro')) -> 'members'), 3,
          'get_group devuelve los tres miembros');
select is(public.get_group(pg_temp.gid('curro')) -> 'me' ->> 'nickname', 'Marta',
          'y el nombre propio en el grupo');
select is(public.get_group(pg_temp.gid('curro')) ->> 'code', pg_temp.code('curro'),
          'y el código, para invitar');
select ok(public.get_group(pg_temp.gid('curro'))::text !~ 'user_id|[0-9a-f]{8}-[0-9a-f]{4}-',
          'sin ningún uuid de los jugadores');

select pg_temp.login('ana');
select pg_temp.keep('familia', public.create_group('Familia', 'Mamá'));
select pg_temp.login('beto');
select throws_ok(format('select public.get_group(%s)', pg_temp.gid('familia')), '42501',
                 'not_a_member', 'get_group de un grupo ajeno da not_a_member');
select throws_ok(format('select public.leave_group(%s)', pg_temp.gid('familia')), '42501',
                 'not_a_member', 'no se puede salir de un grupo ajeno');

-- Nombre en el grupo ---------------------------------------------------------------------
select pg_temp.login('carla');
select is(public.set_username('Beto'), '{"status": "ok", "username": "Beto"}',
          'carla se llama "Beto" en el ranking global');
select pg_temp.login('beto');
select is(public.set_group_nickname(pg_temp.gid('curro'), 'el jefe'), '{"status": "taken"}',
          'no puede llamarse como otro miembro del grupo');
select is(public.set_group_nickname(pg_temp.gid('curro'), 'Beto'),
          '{"status": "ok", "nickname": "Beto"}',
          'sí puede llamarse en el grupo como otro jugador en el ranking global');
select is(public.set_group_nickname(pg_temp.gid('curro'), 'B'), '{"status": "invalid_length"}',
          'un nombre de 1 letra no es válido');

-- Renombrar y expulsar ---------------------------------------------------------------------
select is(public.rename_group(pg_temp.gid('curro'), 'Oficina'), '{"status": "forbidden"}',
          'un miembro no puede renombrar el grupo');
select is(public.expel_member(pg_temp.gid('curro'),
                              (public.get_group(pg_temp.gid('curro')) -> 'members' -> 2 ->> 'member_id')::bigint),
          '{"status": "forbidden"}', 'un miembro no puede expulsar');

select pg_temp.login('ana');
select is(public.rename_group(pg_temp.gid('curro'), 'O'), '{"status": "invalid_group_name"}',
          'el administrador no puede poner un nombre no válido');
select is(public.rename_group(pg_temp.gid('curro'), 'Oficina'),
          '{"status": "ok", "name": "Oficina"}', 'el administrador renombra el grupo');
select is(public.expel_member(pg_temp.gid('curro'),
                              (public.get_group(pg_temp.gid('curro')) -> 'me' ->> 'member_id')::bigint),
          '{"status": "forbidden"}', 'el administrador no puede expulsarse a sí mismo');
select is(public.expel_member(pg_temp.gid('curro'),
                              (public.get_group(pg_temp.gid('curro')) -> 'members' -> 1 ->> 'member_id')::bigint),
          '{"status": "ok"}', 'el administrador expulsa a beto');
select pg_temp.as_admin();
select is((select count(*)::integer from public.group_bans
            where group_id = pg_temp.gid('curro') and user_id = pg_temp.uid('beto')),
          1, 'la expulsión queda registrada');

select pg_temp.login('beto');
select is(public.get_my_groups(), '[]', 'el expulsado ya no ve el grupo');
select is(public.find_group(pg_temp.code('curro')), '{"status": "banned"}',
          'el expulsado no puede volver a buscarlo');
select is(public.join_group(pg_temp.code('curro'), 'Beto'), '{"status": "banned"}',
          'ni a entrar');

-- Salir ----------------------------------------------------------------------------------
select pg_temp.login('carla');
select is(public.leave_group(pg_temp.gid('curro')), '{"status": "ok"}', 'carla sale de Oficina');
select is(public.get_my_groups(), '[]', 'y ya no lo tiene en su lista');

-- Grupo completo y límite de 5 grupos -------------------------------------------------------
select pg_temp.as_admin();
insert into public.group_members (group_id, user_id, nickname)
select pg_temp.gid('curro'), ('f0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid,
       'Relleno ' || i
  from generate_series(1, 49) as i;
select pg_temp.login('carla');
select is(public.find_group(pg_temp.code('curro')), '{"status": "full"}',
          'un grupo con 50 miembros está completo');
select is(public.join_group(pg_temp.code('curro'), 'Marta'), '{"status": "full"}',
          'y no se puede entrar');

select pg_temp.login('ana');
select lives_ok($$select public.create_group('Grupo ' || i, 'Ana') from generate_series(3, 5) as i$$,
                'ana crea tres grupos más (5 en total)');
select is(public.create_group('Sexto', 'Ana'), '{"status": "group_limit"}',
          'no puede crear un sexto grupo');
select pg_temp.login('carla');
select pg_temp.keep('carla', public.create_group('De Carla', 'Marta'));
select pg_temp.login('ana');
select is(public.find_group(pg_temp.code('carla')), '{"status": "group_limit"}',
          'ni unirse a un sexto');

-- Límite de intentos -------------------------------------------------------------------------
select pg_temp.login_id('d0000000-0000-0000-0000-00000000000d');
select is(public.find_group(repeat('X', 21)), '{"status": "not_found"}',
          'un código de más de 20 caracteres no existe');
select pg_temp.as_admin();
select is((select count(*)::integer from public.group_join_failures), 0,
          'y no cuenta como intento');

select pg_temp.login_id('d0000000-0000-0000-0000-00000000000d');
select is(public.find_group('ZZZZZZ'), '{"status": "not_found"}', 'un código que no existe');
select lives_ok($$select public.find_group('ZZZZZY') from generate_series(1, 8)$$,
                'ocho intentos fallidos más (9 en total)');
select is(public.find_group(pg_temp.code('carla')), '{"status": "ok", "name": "De Carla"}',
          'con 9 fallos un código válido aún funciona');
select pg_temp.at('2030-03-13 10:05 Europe/Madrid');
select is(public.join_group('ABC', 'Dani'), '{"status": "not_found"}',
          'un código con otro formato cuenta como fallo (el 10.º)');
select is(public.find_group(pg_temp.code('carla')), '{"status": "too_many"}',
          'tras 10 fallos, un código válido da too_many');
select pg_temp.at('2030-03-13 11:00:01 Europe/Madrid');
select is(public.join_group(pg_temp.code('carla'), 'Dani'),
          jsonb_build_object('status', 'ok', 'group_id', pg_temp.gid('carla')),
          'pasada la hora del primer fallo, vuelve a funcionar');

select * from finish();
rollback;
