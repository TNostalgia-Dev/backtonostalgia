-- 3.5 suggest_answer: umbrales según la longitud y la primera letra (cambio
-- sugerencias-mas-precisas), compleción de prefijo, excluir las ya dadas, una
-- sola sugerencia y límite de frecuencia.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);
\ir helpers/game.psql

-- Respuestas extra en la pregunta 1 del día 2030-03-12 para el umbral.
select id as q1 from public.questions where challenge_date = '2030-03-12' and position = 1 \gset
insert into public.answers (question_id, label, tier) values
  (:q1, 'Agenda', 'vintage'), (:q1, 'Teatro', 'vintage'), (:q1, 'Escalera', 'vintage');

select pg_temp.login('ana');
select pg_temp.at('2030-03-12 10:00 Europe/Madrid');
select (public.start_question(1) ->> 'attempt_id')::bigint as a1 \gset

select pg_temp.logout();
select throws_ok(format('select public.suggest_answer(%s, %L)', :a1, 'carteta'), '42501', null,
                 'anon no puede pedir sugerencias');

select pg_temp.login('ana');
select pg_temp.at('2030-03-12 10:00:01 Europe/Madrid');
select is(public.suggest_answer(:a1, 'carteta'), null, 'sin sugerencias durante la lectura');

select pg_temp.at('2030-03-12 10:00:05 Europe/Madrid');

-- Erratas (spec answer-input)
select is(public.suggest_answer(:a1, 'carteta'), 'Cartera', 'sugiere "Cartera" para "carteta"');

-- Límite de 200 caracteres en bruto antes de normalizar (spec platform-security)
select is(public.suggest_answer(:a1, rpad('carteta', 200, ' ')), 'Cartera',
          'un texto de 200 caracteres se procesa');
select pg_temp.as_admin();
select suggestions as s_before from public.question_attempts where id = :a1 \gset
select pg_temp.login('ana');
select is(public.suggest_answer(:a1, rpad('carteta', 201, ' ')), null,
          'un texto de más de 200 caracteres no devuelve sugerencia');
select pg_temp.as_admin();
select is((select suggestions from public.question_attempts where id = :a1), :s_before,
          'y no cuenta para el límite de consultas');
select pg_temp.login('ana');
select is(public.suggest_answer(:a1, 'xyz'), null, 'sin sugerencia para un texto muy diferente');
select is(public.suggest_answer(:a1, 'ca'), null, 'sin sugerencia con menos de 3 caracteres');
select is(public.suggest_answer(:a1, 'mobil'), 'Móvil', 'con 5 caracteres admite distancia 1');
select is(public.suggest_answer(:a1, 'mvl'), null, 'con 3 caracteres no admite distancia 2');
select is(public.suggest_answer(:a1, 'mocil'), 'Móvil', 'ignora tildes al comparar');
select is(public.suggest_answer(:a1, 'telefomo'), 'Teléfono', 'con 8 caracteres admite distancia 1');
select is(public.suggest_answer(:a1, 'telefnoo'), 'Teléfono', 'con 8 o más caracteres admite distancia 2');
select is(public.suggest_answer(:a1, 'telfno'), null, 'con 6 caracteres no admite distancia 2');
select is(public.suggest_answer(:a1, 'tesoro'), null, 'con 6 caracteres no sugiere "Teatro" a distancia 2');

-- Primera letra (spec answer-input, Umbral de parecido de la sugerencia)
select is(public.suggest_answer(:a1, 'tienda'), null, 'no sugiere "Agenda": cambia la primera letra');
select is(public.suggest_answer(:a1, 'xartera'), 'Cartera', 'con 7 caracteres admite otra primera letra');
select is(public.suggest_answer(:a1, 'rscalera'), 'Escalera', 'una errata en la primera letra de una palabra larga sugiere');
select is(public.suggest_answer(:a1, 'llaves'), 'Llave', 'sugiere "Llave" para el plural no listado');

-- Compleción de prefijo
select is(public.suggest_answer(:a1, 'mech'), 'Mechero', 'completa un prefijo al que le faltan 3 caracteres');
select is(public.suggest_answer(:a1, 'pañu'), 'Pañuelo', 'completa un prefijo con ñ');
select is(public.suggest_answer(:a1, 'pañ'), null, 'no completa prefijos de menos de 4 caracteres');

-- Desempate y exclusiones
select is(public.suggest_answer(:a1, 'carte'), 'Carta', 'gana la de menor distancia');
select is(public.suggest_answer(:a1, 'movil'), null, 'sin sugerencia si el texto ya es una respuesta');
select is(public.suggest_answer(:a1, 'cartero'), 'Cartera', 'antes de darla, sugiere "Cartera" para "cartero"');
select public.submit_answer(:a1, 'Cartera');
select is(public.suggest_answer(:a1, 'cartero'), null, 'después de darla, ya no la sugiere');

-- Otro jugador no puede sondear el intento de ana
select pg_temp.login('beto');
select is(public.suggest_answer(:a1, 'carteta'), null, 'no sugiere en el intento de otro jugador');

-- Límite de frecuencia: 150 consultas por intento
select pg_temp.login('ana');
select count(public.suggest_answer(:a1, 'xyz')) from generate_series(1, 150);
select is(public.suggest_answer(:a1, 'carteta'), null, 'pasado el límite deja de sugerir');

-- Pregunta cerrada
select pg_temp.at('2030-03-12 10:02 Europe/Madrid');
select is(public.suggest_answer(:a1, 'carteta'), null, 'sin sugerencias con la pregunta cerrada');

select * from finish();
rollback;
