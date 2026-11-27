-- 3.8 delete_my_account: borra el usuario y, en cascada, todos sus datos de
-- juego, sin tocar los de otros jugadores.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);
\ir helpers/game.psql

select pg_temp.login('ana');
select pg_temp.play_question(1, '2030-03-12 10:00 Europe/Madrid', array['Móvil', 'Dedal']);
select pg_temp.login('beto');
select pg_temp.play_question(1, '2030-03-12 10:00 Europe/Madrid', array['Móvil']);

select pg_temp.logout();
select throws_ok($$select public.delete_my_account()$$, '42501', null, 'anon no puede borrar cuentas');

select pg_temp.login('ana');
select lives_ok($$select public.delete_my_account()$$, 'el jugador puede borrar su cuenta');

select pg_temp.as_admin();
select is((select count(*)::integer from auth.users where id = pg_temp.uid('ana')), 0, 'borra la identidad');
select is((select count(*)::integer from public.plays where user_id = pg_temp.uid('ana')), 0, 'borra sus partidas');
select is(
  (select count(*)::integer from public.question_attempts qa
    where not exists (select 1 from public.plays p where p.id = qa.play_id)),
  0,
  'no deja intentos huérfanos'
);
select is((select count(*)::integer from public.submissions), 1, 'borra sus respuestas y conserva las de otros');
select is((select count(*)::integer from public.plays where user_id = pg_temp.uid('beto')), 1,
          'no toca las partidas de otros jugadores');

select * from finish();
rollback;
