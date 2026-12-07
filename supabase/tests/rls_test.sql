-- RLS: anon y authenticated no pueden leer ninguna tabla directamente; en
-- particular, ni answers ni las preguntas de días futuros.
-- Ejecutar con: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- RLS activado en todas las tablas del juego --------------------------------
select is(
  (select array_agg(relname::text order by relname)
     from pg_class
    where relnamespace = 'public'::regnamespace
      and relkind = 'r'
      and not relrowsecurity),
  null,
  'todas las tablas de public tienen RLS activado'
);

-- Datos: un día de hoy y otro futuro, con sus respuestas --------------------
insert into public.days (challenge_date, number)
values (current_date, 1), (current_date + 1, 2);
insert into public.questions (challenge_date, position, prompt)
values (current_date, 1, 'Pregunta de hoy'),
       (current_date + 1, 1, 'Pregunta de mañana');
insert into public.answers (question_id, label, tier)
select id, 'Respuesta', 'reliquia' from public.questions;

insert into auth.users (id, email)
values ('11111111-1111-1111-1111-111111111111', 'jugador@example.com');

-- anon -----------------------------------------------------------------------
set local role anon;

select throws_ok($$select * from public.answers$$, '42501', null, 'anon no puede leer answers');
select throws_ok($$select * from public.answer_aliases$$, '42501', null, 'anon no puede leer answer_aliases');
select throws_ok($$select * from public.year_facts$$, '42501', null, 'anon no puede leer year_facts');
select throws_ok(
  $$select prompt from public.questions where challenge_date > current_date$$,
  '42501', null,
  'anon no puede leer preguntas futuras'
);
select throws_ok($$select * from public.questions$$, '42501', null, 'anon no puede leer questions');
select throws_ok($$select * from public.days$$, '42501', null, 'anon no puede leer days');
select throws_ok($$select * from public.plays$$, '42501', null, 'anon no puede leer plays');
select throws_ok(
  $$select * from public.question_attempts$$, '42501', null, 'anon no puede leer question_attempts'
);
select throws_ok($$select * from public.submissions$$, '42501', null, 'anon no puede leer submissions');

-- authenticated --------------------------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select throws_ok($$select * from public.answers$$, '42501', null, 'authenticated no puede leer answers');
select throws_ok($$select * from public.answer_aliases$$, '42501', null,
                 'authenticated no puede leer answer_aliases');
select throws_ok($$select * from public.year_facts$$, '42501', null,
                 'authenticated no puede leer year_facts');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('year-facts', '1990/intruso.webp')$$,
  '42501', null,
  'authenticated no puede subir imágenes al bucket year-facts'
);
select throws_ok(
  $$select public.content_upsert_year_facts(1990::smallint, '[]'::jsonb)$$,
  '42501', null,
  'authenticated no puede cargar hechos'
);
select throws_ok(
  $$select prompt from public.questions where challenge_date > current_date$$,
  '42501', null,
  'authenticated no puede leer preguntas futuras'
);
select throws_ok(
  $$select * from public.questions$$, '42501', null, 'authenticated no puede leer questions'
);
select throws_ok($$select * from public.days$$, '42501', null, 'authenticated no puede leer days');
select throws_ok($$select * from public.plays$$, '42501', null, 'authenticated no puede leer plays');
select throws_ok(
  $$select * from public.question_attempts$$,
  '42501', null,
  'authenticated no puede leer question_attempts'
);
select throws_ok(
  $$select * from public.submissions$$, '42501', null, 'authenticated no puede leer submissions'
);
select throws_ok(
  $$insert into public.plays (user_id, challenge_date)
    values ('11111111-1111-1111-1111-111111111111', current_date)$$,
  '42501', null,
  'authenticated no puede crear partidas directamente'
);
select throws_ok($$select private.bn_now()$$, '42501', null,
                 'authenticated no puede usar las funciones internas');
select throws_ok($$select private.attempt_reveal(1)$$, '42501', null,
                 'authenticated no puede pedir un revelado directamente');

select * from finish();
rollback;
