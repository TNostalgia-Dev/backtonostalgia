-- 3.4 submit_answer: ventana de tiempo con 2 s de tolerancia, validación
-- normalizada, repetidos y sin devolver nunca la rareza.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);
\ir helpers/game.psql

select pg_temp.login('ana');
select pg_temp.at('2030-03-12 10:00 Europe/Madrid');
select (public.start_question(1) ->> 'attempt_id')::bigint as a1 \gset

select pg_temp.logout();
select throws_ok(format('select public.submit_answer(%s, %L)', :a1, 'Móvil'), '42501', null,
                 'anon no puede enviar respuestas');

-- beto no puede responder en el intento de ana
select pg_temp.login('beto');
select pg_temp.at('2030-03-12 10:00:05 Europe/Madrid');
select throws_ok(format('select public.submit_answer(%s, %L)', :a1, 'Móvil'), 'P0002', 'attempt_not_found',
                 'no se puede responder en el intento de otro jugador');

select pg_temp.login('ana');

-- Fase de lectura
select pg_temp.at('2030-03-12 10:00:01 Europe/Madrid');
select is(public.submit_answer(:a1, 'Móvil') ->> 'status', 'reading', 'se rechaza durante la lectura');

-- Periodo de respuesta
select pg_temp.at('2030-03-12 10:00:05 Europe/Madrid');
select is(public.submit_answer(:a1, '  MOVIL ') - 'accepted_count',
          '{"status": "accepted", "label": "Móvil"}'::jsonb,
          'acepta ignorando mayúsculas, tildes y espacios, sin devolver la rareza');
select is(public.submit_answer(:a1, 'movil'), '{"status": "duplicate", "label": "Móvil"}'::jsonb,
          'una respuesta repetida se rechaza indicando cuál es');
select is(public.submit_answer(:a1, 'nevera'), '{"status": "invalid"}'::jsonb,
          'una respuesta que no está en la lista se rechaza');
select is(public.submit_answer(:a1, '   ') ->> 'status', 'invalid', 'una respuesta vacía se rechaza');
select is(public.submit_answer(:a1, null) ->> 'status', 'invalid', 'una respuesta nula se rechaza');
-- Límite de 200 caracteres en bruto antes de normalizar (spec platform-security)
select is(public.submit_answer(:a1, rpad('Móvil', 200, ' ')) ->> 'status', 'duplicate',
          'un texto de 200 caracteres se procesa');
select is(public.submit_answer(:a1, rpad('Móvil', 201, ' ')), '{"status": "invalid"}'::jsonb,
          'un texto de más de 200 caracteres se descarta como no válido');
select is(public.submit_answer(:a1, 'llaves') ->> 'status', 'invalid', 'un plural no listado no coincide');
select is((public.submit_answer(:a1, 'Teléfono') ->> 'accepted_count')::integer, 2,
          'los sinónimos cuentan como respuestas distintas');

-- A los 59 s del periodo (abre a las 10:00:03)
select pg_temp.at('2030-03-12 10:01:02 Europe/Madrid');
select is(public.submit_answer(:a1, 'cartera') ->> 'status', 'accepted', 'se acepta a los 59 s');

-- Dentro de la tolerancia de 2 s (cierra a las 10:01:03)
select pg_temp.at('2030-03-12 10:01:04.9 Europe/Madrid');
select is(public.submit_answer(:a1, 'llave') ->> 'status', 'accepted', 'se acepta dentro de la tolerancia de 2 s');

-- Pasada la tolerancia
select pg_temp.at('2030-03-12 10:01:05.1 Europe/Madrid');
select is(public.submit_answer(:a1, 'dedal'), '{"status": "closed"}'::jsonb,
          'pasados los 62 s se rechaza');

select pg_temp.as_admin();
select is((select closed_at from public.question_attempts where id = :a1),
          timestamptz '2030-03-12 10:01:03 Europe/Madrid',
          'y la pregunta queda cerrada a su hora de fin');
select is((select points from public.question_attempts where id = :a1), 6,
          'con los puntos de las respuestas aceptadas (1 + 2 + 2 + 1)');
select is((select count(*)::integer from public.submissions where attempt_id = :a1), 4,
          'solo se registran las respuestas aceptadas');

select pg_temp.login('ana');
select is(public.submit_answer(:a1, 'Pañuelo') ->> 'status', 'closed', 'una pregunta cerrada no admite respuestas');

select * from finish();
rollback;
