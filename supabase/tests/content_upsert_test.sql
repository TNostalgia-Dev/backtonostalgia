-- 4.3 content_upsert_day: carga atómica e idempotente del contenido, y
-- rareza fija en los días ya jugados.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- Tres preguntas con dos respuestas cada una (el mínimo de 25 lo comprueba
-- content:check; aquí basta con la forma).
create function pg_temp.questions(p_reliquia text default 'Dedal') returns jsonb
language sql as $$
  select jsonb_agg(jsonb_build_object(
           'prompt', 'Pregunta ' || n,
           'answers', jsonb_build_array(
             jsonb_build_object('label', 'Móvil', 'tier', 'siempre'),
             jsonb_build_object('label', p_reliquia, 'tier', 'reliquia'))))
    from generate_series(1, 3) n
$$;

insert into auth.users (id, email) values ('a0000000-0000-0000-0000-00000000000a', 'ana@example.com');

-- Permisos
set local role authenticated;
select throws_ok($$select public.content_upsert_day('2030-03-11', 1, pg_temp.questions())$$, '42501', null,
                 'los jugadores no pueden cargar contenido');
set local role anon;
select throws_ok($$select public.content_upsert_day('2030-03-11', 1, pg_temp.questions())$$, '42501', null,
                 'anon no puede cargar contenido');
reset role;
set local role service_role;

-- Creación e idempotencia
select is(public.content_upsert_day('2030-03-11', 1, pg_temp.questions()), 'created', 'crea un día nuevo');
select is(public.content_upsert_day('2030-03-11', 1, pg_temp.questions()), 'unchanged',
          'cargar dos veces lo mismo no cambia nada');
select is((select count(*)::integer from public.answers), 6, 'no duplica respuestas');
select is(public.content_upsert_day('2030-03-11', 5, pg_temp.questions()), 'renumbered', 'puede cambiar el número');

-- Un día sin jugar se puede corregir
select is(public.content_upsert_day('2030-03-11', 5, pg_temp.questions('Brújula')), 'updated',
          'corrige un día que nadie ha jugado');
select is((select count(*)::integer from public.answers where label = 'Brújula'), 3, 'con el contenido nuevo');
select is((select count(*)::integer from public.answers where label = 'Dedal'), 0, 'y sin el anterior');

-- Validaciones
select throws_ok($$select public.content_upsert_day('2030-03-12', 2, pg_temp.questions() - 0)$$, 'P0001',
                 'content_invalid: el día 2030-03-12 debe tener 3 preguntas', 'exige 3 preguntas');
select throws_ok(
  $$select public.content_upsert_day('2030-03-12', 2,
      jsonb_set(pg_temp.questions(), '{0,answers,0,tier}', '"reliquia"'))$$,
  '23505', null,
  'rechaza dos Reliquias en una pregunta'
);

-- Un día jugado no se puede modificar
reset role;
insert into public.plays (user_id, challenge_date) values ('a0000000-0000-0000-0000-00000000000a', '2030-03-11');
insert into public.question_attempts (play_id, question_id, reading_ends_at, ends_at)
select p.id, q.id, now(), now() + interval '1 minute'
  from public.plays p, public.questions q
 where q.challenge_date = '2030-03-11' and q.position = 1;
set local role service_role;

select throws_ok($$select public.content_upsert_day('2030-03-11', 5, pg_temp.questions())$$, 'P0001',
                 'day_already_played: el día 2030-03-11 ya se ha jugado y su contenido no puede cambiar',
                 'no modifica un día ya jugado');
select is(public.content_upsert_day('2030-03-11', 5, pg_temp.questions('Brújula')), 'unchanged',
          'pero sí acepta volver a cargarlo igual');

select * from finish();
rollback;
