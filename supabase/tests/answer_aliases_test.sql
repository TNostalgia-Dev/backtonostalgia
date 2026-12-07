-- Alias de respuestas (cambios contenido-amplio-con-alias y
-- alias-a-la-primera-y-respuestas-obvias; spec answer-input): un alias se
-- acepta a la primera como su respuesta, cuenta como repetida si su respuesta
-- ya está dada, puntúa una vez, no lleva a sugerencias y se carga con
-- content_upsert_day.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);
\ir helpers/game.psql

-- Pregunta 1 del día 2030-03-12: alias sobre los datos comunes.
select id as q1 from public.questions where challenge_date = '2030-03-12' and position = 1 \gset

insert into public.answers (question_id, label, tier) values
  (:q1, 'Televisión', 'vintage'), (:q1, 'Minino', 'vintage'), (:q1, 'Mina', 'vintage');

insert into public.answer_aliases (answer_id, question_id, label)
select a.id, :q1, al.label
  from (values ('Móvil', 'Celular'), ('Cartera', 'Billetera'), ('Televisión', 'TV'), ('Minino', 'Mino'))
         as al(answer, label)
  join public.answers a on a.question_id = :q1 and a.label = al.answer;

select pg_temp.login('ana');
select pg_temp.at('2030-03-12 10:00 Europe/Madrid');
select (public.start_question(1) ->> 'attempt_id')::bigint as a1 \gset
select pg_temp.at('2030-03-12 10:00:05 Europe/Madrid');

-- submit_answer con un alias
select is(public.submit_answer(:a1, 'celular') - 'accepted_count', '{"status": "accepted", "label": "Móvil"}'::jsonb,
          'un alias se acepta a la primera, con su forma principal');
select pg_temp.as_admin();
select is((select count(*)::integer from public.submissions s join public.answers a on a.id = s.answer_id
            where s.attempt_id = :a1 and a.label = 'Móvil'), 1,
          'y registra su respuesta');
select pg_temp.login('ana');
select is(public.submit_answer(:a1, 'celular'), '{"status": "duplicate", "label": "Móvil"}'::jsonb,
          'el alias de una respuesta ya dada es repetida, con la forma principal');
select is(public.submit_answer(:a1, 'MOVIL'), '{"status": "duplicate", "label": "Móvil"}'::jsonb,
          'la forma principal de una respuesta dada por su alias es repetida');
select is(public.submit_answer(:a1, 'tv') ->> 'label', 'Televisión', 'un alias de 2 letras también se acepta');

-- suggest_answer
select is(public.suggest_answer(:a1, 'billetera'), null, 'un alias exacto no lleva a ninguna sugerencia');
select is(public.suggest_answer(:a1, 'mino'), null,
          'tampoco cuando hay una respuesta a distancia 1: el envío ya lo acepta');
select is(public.suggest_answer(:a1, 'billetra'), 'Cartera', 'una errata en un alias sugiere la forma principal');
select is(public.suggest_answer(:a1, 'billet'), 'Cartera', 'un prefijo de un alias sugiere la forma principal');
select is(public.suggest_answer(:a1, 'mina'), null, 'sin sugerencia si el texto ya es una forma principal');
select is(public.suggest_answer(:a1, 'celulr'), null, 'ni con una errata del alias de una respuesta ya dada');
select is(public.submit_answer(:a1, 'mino') ->> 'label', 'Minino', 'el alias que no se sugiere se acepta al enviarlo');

select public.finish_question(:a1);
select pg_temp.as_admin();
select is((select points from public.question_attempts where id = :a1), 11,
          'Móvil (1), Televisión (5) y Minino (5): Móvil puntúa una sola vez aunque se envíe también su alias');

-- content_upsert_day con alias
create function pg_temp.content(p_aliases jsonb) returns jsonb
language sql as $$
  select jsonb_agg(jsonb_build_object(
           'prompt', 'Pregunta ' || n,
           'answers', jsonb_build_array(
             jsonb_build_object('label', 'Nevera', 'tier', 'siempre', 'aliases', p_aliases),
             jsonb_build_object('label', 'Dedal', 'tier', 'reliquia'))))
    from generate_series(1, 3) n
$$;

set local role service_role;
select is(public.content_upsert_day('2031-01-01', 9, pg_temp.content('["Frigorífico", "Frigo"]')), 'created',
          'carga un día con alias');
select is(public.content_upsert_day('2031-01-01', 9, pg_temp.content('["Frigo", "Frigorífico"]')), 'unchanged',
          'volver a cargarlo igual no cambia nada, aunque los alias vengan en otro orden');
reset role;
select is((select count(*)::integer from public.answer_aliases al
             join public.questions q on q.id = al.question_id where q.challenge_date = '2031-01-01'), 6,
          'guarda los alias de las tres preguntas');
set local role service_role;
select is(public.content_upsert_day('2031-01-01', 9, pg_temp.content('["Frigo"]')), 'updated',
          'un cambio solo en los alias es un cambio del día');
select is(public.content_upsert_day('2031-01-02', 10, pg_temp.content(null)), 'created',
          'un día sin alias se carga como antes');
select is(public.content_upsert_day('2031-01-02', 10, pg_temp.content('[]')), 'unchanged',
          'sin alias y con una lista vacía es lo mismo');
select throws_ok($$select public.content_upsert_day('2031-01-03', 11, pg_temp.content('["Dedal"]'))$$, 'P0001',
                 'content_invalid: el alias "Dedal" de la pregunta 1 del día 2031-01-03 repite una respuesta',
                 'un alias igual a una forma principal hace fallar la carga');
select throws_ok($$select public.content_upsert_day('2031-01-03', 11, pg_temp.content('["Frigo", "frigo"]'))$$,
                 '23505', null, 'un alias repetido hace fallar la carga');
reset role;
select is((select count(*)::integer from public.days where challenge_date = '2031-01-03'), 0,
          'y no publica nada');

select * from finish();
rollback;
