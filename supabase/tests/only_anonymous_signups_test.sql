-- Hook before-user-created: solo se crean usuarios anónimos (spec
-- platform-security; cambio cuenta-con-codigo, design.md, decisión 5).
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

select is(
  private.hook_only_anonymous_signups('{"user": {"id": "x", "email": "", "is_anonymous": true}}'),
  '{}'::jsonb,
  'deja crear un usuario anónimo'
);

select is(
  private.hook_only_anonymous_signups(
    '{"user": {"email": "eva@example.com", "is_anonymous": false,
               "app_metadata": {"provider": "email"}}}'
  ) -> 'error' ->> 'http_code',
  '403',
  'rechaza un alta con email'
);

select is(
  private.hook_only_anonymous_signups('{"user": {"phone": "600000000"}}') -> 'error' ->> 'http_code',
  '403',
  'rechaza un alta que no dice ser anónima'
);

select ok(
  not has_function_privilege('anon', 'private.hook_only_anonymous_signups(jsonb)', 'EXECUTE'),
  'anon no puede ejecutar el hook'
);
select ok(
  not has_function_privilege('authenticated', 'private.hook_only_anonymous_signups(jsonb)', 'EXECUTE'),
  'authenticated no puede ejecutar el hook'
);
select ok(
  has_function_privilege('supabase_auth_admin', 'private.hook_only_anonymous_signups(jsonb)', 'EXECUTE'),
  'Supabase Auth puede ejecutar el hook'
);

select * from finish();
rollback;
