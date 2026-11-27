-- Borrado de cuenta (spec player-account; design.md, decisión 9).
-- Borra el usuario de auth.users; el "on delete cascade" de plays arrastra
-- sus intentos y respuestas.

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users where id = private.require_uid();
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
