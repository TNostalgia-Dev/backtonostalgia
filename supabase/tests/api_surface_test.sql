-- Superficie de la API (spec platform-security; cambio endurecer-seguridad,
-- design.md, decisión 2): qué pueden hacer anon y authenticated con lo que hay
-- en el esquema public. Los objetos de extensiones no cuentan.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

create temporary view own_relations as
select c.oid, c.relname::text as name, c.relkind
  from pg_class c
 where c.relnamespace = 'public'::regnamespace
   and not exists (select 1 from pg_depend d
                    where d.classid = 'pg_class'::regclass and d.objid = c.oid and d.deptype = 'e');

create temporary view own_functions as
select p.oid, p.proname::text as name
  from pg_proc p
 where p.pronamespace = 'public'::regnamespace
   and not exists (select 1 from pg_depend d
                    where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e');

select is(
  (select array_agg(name order by name)
     from own_relations
    where relkind in ('r', 'p', 'v', 'm', 'f')
      and (has_table_privilege('anon', oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
           or has_table_privilege('authenticated', oid,
                                  'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'))),
  null,
  'ninguna tabla ni vista de public da privilegios a anon ni authenticated'
);

select is(
  (select array_agg(name order by name)
     from own_relations
    where relkind = 'S'
      and (has_sequence_privilege('anon', oid, 'USAGE,SELECT,UPDATE')
           or has_sequence_privilege('authenticated', oid, 'USAGE,SELECT,UPDATE'))),
  null,
  'ninguna secuencia de public da privilegios a anon ni authenticated'
);

select is(
  (select array_agg(name order by name)
     from own_functions
    where has_function_privilege('anon', oid, 'EXECUTE')),
  null,
  'anon no puede ejecutar ninguna función de public'
);

select is(
  (select array_agg(name order by name)
     from own_functions
    where has_function_privilege('authenticated', oid, 'EXECUTE')),
  array['clear_username', 'create_group', 'delete_my_account', 'expel_member', 'find_group',
        'finish_question', 'get_day_results', 'get_group', 'get_group_ranking',
        'get_member_answers', 'get_my_groups', 'get_my_profile', 'get_my_stats', 'get_ranking',
        'get_today', 'join_group', 'leave_group', 'rename_group', 'set_group_nickname',
        'set_username', 'start_question', 'submit_answer', 'suggest_answer'],
  'authenticated solo puede ejecutar las funciones del juego'
);

select ok(
  has_function_privilege('service_role', 'public.current_challenge_date()', 'EXECUTE'),
  'service_role puede ejecutar current_challenge_date (tests e2e)'
);
select ok(
  has_function_privilege('service_role', 'public.content_upsert_day(date, integer, jsonb)', 'EXECUTE'),
  'service_role puede ejecutar content_upsert_day (content:push)'
);
select ok(
  has_function_privilege('service_role', 'public.content_upsert_year_facts(smallint, jsonb)', 'EXECUTE'),
  'service_role puede ejecutar content_upsert_year_facts (content:facts:push)'
);
select ok(
  has_function_privilege('service_role', 'public.content_image_credits(smallint)', 'EXECUTE'),
  'service_role puede ejecutar content_image_credits (content:facts:push)'
);

-- Retirar nombres (cambio ranking-solo-con-nombre): solo con la clave secreta.
select ok(
  has_function_privilege('service_role', 'public.admin_block_username(text)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.admin_block_username(text)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.admin_block_username(text)', 'EXECUTE'),
  'solo service_role puede ejecutar admin_block_username (admin:block-name)'
);
select ok(
  not has_table_privilege('anon', 'private.blocked_usernames', 'SELECT,INSERT,UPDATE,DELETE')
  and not has_table_privilege('authenticated', 'private.blocked_usernames', 'SELECT,INSERT,UPDATE,DELETE'),
  'ni anon ni authenticated pueden leer ni cambiar los nombres bloqueados'
);

-- Una tabla nueva sin grants explícitos nace cerrada (privilegios por defecto).
create table public.api_surface_probe (id integer);
select ok(
  not has_table_privilege('anon', 'public.api_surface_probe', 'SELECT,INSERT,UPDATE,DELETE')
  and not has_table_privilege('authenticated', 'public.api_surface_probe', 'SELECT,INSERT,UPDATE,DELETE'),
  'una tabla nueva de public no da privilegios a anon ni authenticated'
);

select * from finish();
rollback;
