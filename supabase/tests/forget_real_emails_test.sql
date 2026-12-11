-- Limpieza de los emails reales ya vinculados (spec privacy-compliance; cambio
-- cuenta-con-codigo, design.md, decisión 8): las cuentas con email real
-- vuelven a ser anónimas y conservan su progreso; las del código de cuenta
-- (email sintético) no cambian.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into public.days (challenge_date, number) values ('2030-03-11', 1);

insert into auth.users (id, email, email_confirmed_at, encrypted_password, is_anonymous,
                        email_change, email_change_token_new) values
  -- email real confirmado
  ('d0000000-0000-0000-0000-00000000000d', 'eva@example.com', now(), '', false, '', ''),
  -- código de cuenta
  ('e0000000-0000-0000-0000-00000000000e', 'k3p7qx@cuentas.backtonostalgia.invalid', now(),
   '$2a$10$hash', false, '', ''),
  -- anónima con un email pendiente de confirmar
  ('f0000000-0000-0000-0000-00000000000f', null, null, '', true, 'fran@example.com', 'token');

insert into auth.identities (provider_id, user_id, identity_data, provider) values
  ('d0000000-0000-0000-0000-00000000000d', 'd0000000-0000-0000-0000-00000000000d',
   '{"sub": "d0000000-0000-0000-0000-00000000000d", "email": "eva@example.com"}', 'email'),
  ('e0000000-0000-0000-0000-00000000000e', 'e0000000-0000-0000-0000-00000000000e',
   '{"sub": "e0000000-0000-0000-0000-00000000000e", "email": "k3p7qx@cuentas.backtonostalgia.invalid"}',
   'email');

insert into auth.one_time_tokens (id, user_id, token_type, token_hash, relates_to) values
  (gen_random_uuid(), 'f0000000-0000-0000-0000-00000000000f', 'email_change_token_new', 'h',
   'fran@example.com');

insert into public.plays (user_id, challenge_date, started_at) values
  ('d0000000-0000-0000-0000-00000000000d', '2030-03-11', '2030-03-11 10:00 Europe/Madrid');

select is(private.forget_real_emails(), 2, 'limpia la cuenta con email real y la del email pendiente');

select is((select email from auth.users where id = 'd0000000-0000-0000-0000-00000000000d'), null,
          'la cuenta con email real se queda sin email');
select ok((select is_anonymous from auth.users where id = 'd0000000-0000-0000-0000-00000000000d'),
          'y vuelve a ser anónima');
select is((select email_confirmed_at from auth.users where id = 'd0000000-0000-0000-0000-00000000000d'),
          null, 'sin email confirmado');
select ok(not exists (select 1 from auth.identities
                       where user_id = 'd0000000-0000-0000-0000-00000000000d'),
          'sin identidad de email');
select ok(exists (select 1 from public.plays
                   where user_id = 'd0000000-0000-0000-0000-00000000000d'),
          'conserva sus partidas');

select is((select email from auth.users where id = 'e0000000-0000-0000-0000-00000000000e'),
          'k3p7qx@cuentas.backtonostalgia.invalid', 'la cuenta con código conserva su email sintético');
select ok(not (select is_anonymous from auth.users where id = 'e0000000-0000-0000-0000-00000000000e'),
          'y sigue sin ser anónima');
select ok(exists (select 1 from auth.identities
                   where user_id = 'e0000000-0000-0000-0000-00000000000e' and provider = 'email'),
          'y conserva su identidad');

select is((select email_change from auth.users where id = 'f0000000-0000-0000-0000-00000000000f'), '',
          'la anónima se queda sin email pendiente');
select ok(not exists (select 1 from auth.one_time_tokens
                       where user_id = 'f0000000-0000-0000-0000-00000000000f'),
          'ni enlace pendiente');

select is(private.forget_real_emails(), 0, 'una segunda pasada no cambia nada');

select * from finish();
rollback;
