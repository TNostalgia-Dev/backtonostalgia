-- Ranking solo con nombre (cambio ranking-solo-con-nombre; specs leaderboard,
-- player-account, platform-security y privacy-compliance):
--   1. get_ranking no devuelve la clasificación a quien no tiene nombre;
--   2. nombres bloqueados, que set_username rechaza como reservados;
--   3. admin_block_username, para retirar un nombre ofensivo con la clave
--      secreta (pnpm admin:block-name).

-- ---------------------------------------------------------------------------
-- 1. Ranking global solo con nombre (design.md, decisión 1)
-- ---------------------------------------------------------------------------
-- Sin nombre se devuelve la misma forma, sin filas, sin total y sin posición,
-- y sin calcular la clasificación. El periodo se sigue validando.

create or replace function public.get_ranking(p_period text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_from date;
  v_to date;
  v_user_ids uuid[];
  v_names text[];
  v_keys text[];
begin
  if not exists (select 1 from public.profiles
                  where user_id = v_uid and username is not null) then
    select from_date, to_date into v_from, v_to from private.period_bounds(p_period);
    return jsonb_build_object(
      'period', p_period,
      'from', v_from,
      'to', v_to,
      'total', 0,
      'has_name', false,
      'rows', '[]'::jsonb,
      'me', null::jsonb
    );
  end if;

  select array_agg(user_id order by user_id),
         array_agg(username order by user_id),
         array_agg(username_key order by user_id)
    into v_user_ids, v_names, v_keys
    from public.profiles
   where username is not null;

  return private.leaderboard(p_period, v_uid, v_user_ids, v_names, v_keys);
end;
$$;

revoke execute on function public.get_ranking(text) from public, anon;
grant execute on function public.get_ranking(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Nombres bloqueados (design.md, decisiones 3 y 4)
-- ---------------------------------------------------------------------------
-- Sin user_id: no cuelga de ninguna cuenta, así que borrarla no desbloquea el
-- nombre y no guarda datos del jugador (spec privacy-compliance). La clave es
-- la de los reservados (sin mayúsculas, tildes, espacios, "_", "." ni "-").

create table private.blocked_usernames (
  name_key text primary key,
  name text not null,
  blocked_at timestamptz not null default now()
);

comment on table private.blocked_usernames is
  'Nombres del ranking retirados por ofensivos (pnpm admin:block-name). Nadie puede volver a ponérselos.';

revoke all on table private.blocked_usernames from public, anon, authenticated;

-- set_username: igual que en 20261212100000_ranking_global.sql, más la
-- comprobación de los bloqueados, que responde como un reservado.
create or replace function public.set_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_now timestamptz := private.bn_now();
  v_check jsonb := private.check_display_name(p_username, 20);
  v_name text;
  v_profile public.profiles;
begin
  if v_check ->> 'status' <> 'ok' then
    return jsonb_build_object('status', v_check ->> 'status');
  end if;
  v_name := v_check ->> 'name';

  if exists (select 1 from private.blocked_usernames
              where name_key = private.display_name_reserved_key(v_name)) then
    return jsonb_build_object('status', 'reserved');
  end if;

  select * into v_profile from public.profiles where user_id = v_uid for update;
  if found and v_profile.username is not distinct from v_name then
    return jsonb_build_object('status', 'ok', 'username', v_name);
  end if;
  if found and v_profile.username_changed_at > v_now - interval '60 seconds' then
    return jsonb_build_object('status', 'too_many');
  end if;

  begin
    insert into public.profiles (user_id, username, username_changed_at)
    values (v_uid, v_name, v_now)
    on conflict (user_id) do update
      set username = excluded.username,
          username_changed_at = excluded.username_changed_at;
  exception when unique_violation then
    return jsonb_build_object('status', 'taken');
  end;

  return jsonb_build_object('status', 'ok', 'username', v_name);
end;
$$;

revoke execute on function public.set_username(text) from public, anon;
grant execute on function public.set_username(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Retirar un nombre (design.md, decisión 5)
-- ---------------------------------------------------------------------------
-- Bloquea el nombre y se lo quita a quien lo tenga, también en sus variantes
-- ("Insulto.99" para "Insulto99"). No toca username_changed_at: el jugador
-- puede elegir otro al momento. Idempotente. Devuelve
--   { status: 'ok', name, cleared } o { status: 'invalid' }.

create function public.admin_block_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_check jsonb := private.check_display_name(p_username, 20, false);
  v_name text;
  v_key text;
  v_cleared integer;
begin
  if v_check ->> 'status' <> 'ok' then
    return jsonb_build_object('status', 'invalid');
  end if;
  v_name := v_check ->> 'name';
  v_key := private.display_name_reserved_key(v_name);

  insert into private.blocked_usernames (name_key, name)
  values (v_key, v_name)
  on conflict (name_key) do nothing;

  update public.profiles
     set username = null
   where username is not null
     and private.display_name_reserved_key(username) = v_key;
  get diagnostics v_cleared = row_count;

  return jsonb_build_object('status', 'ok', 'name', v_name, 'cleared', v_cleared);
end;
$$;

revoke execute on function public.admin_block_username(text) from public, anon, authenticated;
grant execute on function public.admin_block_username(text) to service_role;
