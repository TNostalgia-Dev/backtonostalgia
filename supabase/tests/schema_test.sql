-- Esquema base: tablas, rareza, normalización y restricciones del contenido.
-- Ejecutar con: pnpm db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

-- Tablas y tipos ------------------------------------------------------------
select has_table('public', 'days', 'existe days');
select has_table('public', 'questions', 'existe questions');
select has_table('public', 'answers', 'existe answers');
select has_table('public', 'answer_aliases', 'existe answer_aliases');
select ok((select relrowsecurity from pg_class where oid = 'public.answer_aliases'::regclass),
          'answer_aliases tiene la RLS activada');
select has_table('public', 'year_facts', 'existe year_facts');
select ok((select relrowsecurity from pg_class where oid = 'public.year_facts'::regclass),
          'year_facts tiene la RLS activada');
select has_table('public', 'plays', 'existe plays');
select has_table('public', 'question_attempts', 'existe question_attempts');
select has_table('public', 'submissions', 'existe submissions');
select enum_has_labels(
  'public', 'tier',
  array['siempre', 'ayer', 'retro', 'vintage', 'reliquia'],
  'tier tiene los cinco niveles en orden'
);

-- Puntos por nivel ----------------------------------------------------------
select is(public.tier_points('siempre'), 1, 'Lo de siempre vale 1');
select is(public.tier_points('ayer'), 2, 'De ayer vale 2');
select is(public.tier_points('retro'), 3, 'Retro vale 3');
select is(public.tier_points('vintage'), 5, 'Vintage vale 5');
select is(public.tier_points('reliquia'), 10, 'Reliquia vale 10');

-- Normalización: misma batería que src/domain/normalize.test.ts -------------
select is(public.bn_normalize('Móvil'), 'movil', 'quita la tilde');
select is(public.bn_normalize('  MOVIL '), 'movil', 'ignora mayúsculas y espacios en los extremos');
select is(public.bn_normalize('año'), 'año', 'conserva la ñ');
select is(public.bn_normalize('AÑO'), 'año', 'pasa Ñ a ñ');
select is(public.bn_normalize('Pingüino'), 'pinguino', 'quita la diéresis');
select is(public.bn_normalize('crème brûlée'), 'creme brulee', 'quita tildes graves y circunflejas');
select is(public.bn_normalize('ÁÉÍÓÚ'), 'aeiou', 'quita tildes en mayúsculas');
select is(public.bn_normalize(E'pan   con\ttomate'), 'pan con tomate', 'colapsa espacios y tabuladores');
select is(public.bn_normalize('Llaves'), 'llaves', 'no quita plurales');

-- Restricciones del contenido -----------------------------------------------
insert into public.days (challenge_date, number) values ('2030-01-01', 1);
insert into public.questions (challenge_date, position, prompt)
values ('2030-01-01', 1, 'Cosas que puedes llevar en el bolsillo'),
       ('2030-01-01', 2, 'Animales de granja');

insert into public.answers (question_id, label, tier)
select id, 'Móvil', 'siempre' from public.questions where position = 1;

select is(
  (select normalized from public.answers where label = 'Móvil'),
  'movil',
  'answers.normalized se genera con bn_normalize'
);

select throws_ok(
  $$insert into public.answers (question_id, label, tier)
    select id, '  MOVIL ', 'ayer' from public.questions where position = 1$$,
  '23505', null,
  'no admite dos respuestas iguales tras normalizar en la misma pregunta'
);

select lives_ok(
  $$insert into public.answers (question_id, label, tier)
    select id, 'Teléfono', 'ayer' from public.questions where position = 1$$,
  'admite sinónimos que son palabras distintas'
);

select lives_ok(
  $$insert into public.answers (question_id, label, tier)
    select id, 'Móvil', 'siempre' from public.questions where position = 2$$,
  'la misma respuesta puede estar en otra pregunta'
);

select lives_ok(
  $$insert into public.answers (question_id, label, tier)
    select id, 'Dedal', 'reliquia' from public.questions where position = 1$$,
  'admite una Reliquia por pregunta'
);

select throws_ok(
  $$insert into public.answers (question_id, label, tier)
    select id, 'Brújula', 'reliquia' from public.questions where position = 1$$,
  '23505', null,
  'no admite una segunda Reliquia en la misma pregunta'
);

select lives_ok(
  $$insert into public.answers (question_id, label, tier)
    select id, 'Alpaca', 'reliquia' from public.questions where position = 2$$,
  'otra pregunta puede tener su propia Reliquia'
);

select throws_ok(
  $$insert into public.answers (question_id, label, tier)
    select id, '   ', 'siempre' from public.questions where position = 1$$,
  '23514', null,
  'no admite respuestas vacías'
);

select throws_ok(
  $$insert into public.questions (challenge_date, position, prompt)
    values ('2030-01-01', 4, 'Cuarta pregunta')$$,
  '23514', null,
  'un día solo tiene las posiciones 1 a 3'
);

select throws_ok(
  $$insert into public.questions (challenge_date, position, prompt)
    values ('2030-01-01', 1, 'Otra primera pregunta')$$,
  '23505', null,
  'no admite dos preguntas en la misma posición del mismo día'
);

select * from finish();
rollback;
