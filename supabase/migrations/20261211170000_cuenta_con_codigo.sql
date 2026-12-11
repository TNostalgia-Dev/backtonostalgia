-- Código de cuenta en lugar de email (specs player-account, privacy-compliance
-- y platform-security; cambio cuenta-con-codigo, design.md, decisiones 5 y 8):
--   1. hook before-user-created: solo se crean usuarios anónimos;
--   2. limpieza única de los emails reales ya vinculados.
-- El código de cuenta usa emails sintéticos @cuentas.backtonostalgia.invalid
-- que pone la Edge Function account-code; esos no se tocan.

-- ---------------------------------------------------------------------------
-- 1. Solo altas anónimas
-- ---------------------------------------------------------------------------
-- Supabase Auth llama a este hook antes de crear un usuario. El evento trae
-- user.is_anonymous (true en signInAnonymously, false en un alta con email,
-- teléfono u OAuth). updateUserById y signInWithPassword no crean usuarios,
-- así que el código de cuenta no pasa por aquí. Se activa en config.jsonc
-- (local) y en el panel de Auth (dev y prod).

create function private.hook_only_anonymous_signups(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
begin
  if coalesce((event -> 'user' ->> 'is_anonymous')::boolean, false) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Solo se admiten cuentas anónimas.'
    )
  );
end;
$$;

revoke execute on function private.hook_only_anonymous_signups(jsonb) from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.hook_only_anonymous_signups(jsonb) to supabase_auth_admin;

-- ---------------------------------------------------------------------------
-- 2. Limpieza de los emails reales
-- ---------------------------------------------------------------------------
-- Las cuentas con un email real (o con un cambio de email pendiente) vuelven a
-- ser anónimas: conservan su identificador, sus sesiones y sus partidas, se
-- les aplica el borrado por inactividad y pueden crear un código. Los campos
-- de texto de GoTrue quedan como en una cuenta anónima: cadena vacía, no null.
-- Es una función para poder probarla (supabase/tests/forget_real_emails_test.sql);
-- la migración la ejecuta una vez.

create function private.forget_real_emails()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_synthetic constant text := '%@cuentas.backtonostalgia.invalid';
  v_count integer;
begin
  create temporary table real_email_users on commit drop as
  select id, coalesce(email, '') like v_synthetic as has_code
    from auth.users
   where (coalesce(email, '') <> '' and email not like v_synthetic)
      or coalesce(email_change, '') <> '';

  delete from auth.identities i
   using real_email_users r
   where i.user_id = r.id
     and i.provider = 'email'
     and not r.has_code;

  delete from auth.one_time_tokens t
   using real_email_users r
   where t.user_id = r.id;

  -- Cuentas con email real: vuelven a ser anónimas.
  update auth.users u
     set email = null,
         email_confirmed_at = null,
         encrypted_password = '',
         confirmation_token = '',
         confirmation_sent_at = null,
         recovery_token = '',
         recovery_sent_at = null,
         reauthentication_token = '',
         is_anonymous = true
    from real_email_users r
   where u.id = r.id
     and not r.has_code;

  -- Todas: sin cambio de email pendiente.
  update auth.users u
     set email_change = '',
         email_change_token_new = '',
         email_change_token_current = '',
         email_change_confirm_status = 0,
         email_change_sent_at = null
    from real_email_users r
   where u.id = r.id;

  select count(*)::integer into v_count from real_email_users;
  drop table real_email_users;
  return v_count;
end;
$$;

revoke execute on function private.forget_real_emails() from public, anon, authenticated;

select private.forget_real_emails();