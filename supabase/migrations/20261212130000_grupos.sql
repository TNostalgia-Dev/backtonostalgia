-- Grupos (cambio grupos, design.md): grupos con código de invitación,
-- miembros con un nombre propio en cada grupo, expulsiones, límite de
-- intentos al buscar códigos, ranking del grupo y respuestas del día de los
-- miembros. Reutiliza private.check_display_name y private.leaderboard
-- (migración *_ranking_global.sql).

-- ---------------------------------------------------------------------------
-- 1. Tablas (design.md, decisión 1)
-- ---------------------------------------------------------------------------
-- Alfabeto de los códigos: 23 letras, sin I, L ni O. src/domain/groupCode.ts
-- usa el mismo y su test lo compara con este check.
create table public.groups (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 3 and 30),
  code text not null unique check (code ~ '^[A-HJKMNP-Z]{6}$'),
  created_at timestamptz not null default now()
);

-- El id de la pertenencia es lo único que ve el cliente de otro jugador:
-- nunca su uuid.
create table public.group_members (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 3 and 20),
  nickname_key text generated always as (public.bn_normalize(nickname)) stored,
  is_admin boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (group_id, user_id),
  unique (group_id, nickname_key)
);
create unique index group_members_one_admin on public.group_members (group_id) where is_admin;
create index group_members_user_id on public.group_members (user_id);

create table public.group_bans (
  group_id bigint references public.groups (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  primary key (group_id, user_id)
);
create index group_bans_user_id on public.group_bans (user_id);

-- Solo los intentos fallidos (código que no existe), para el límite de 10 por
-- hora y cuenta.
create table public.group_join_failures (
  user_id uuid not null references auth.users (id) on delete cascade,
  failed_at timestamptz not null
);
create index group_join_failures_user on public.group_join_failures (user_id, failed_at);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_bans enable row level security;
alter table public.group_join_failures enable row level security;
revoke all on table
  public.groups,
  public.group_members,
  public.group_bans,
  public.group_join_failures
from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Traspaso de la administración y grupos vacíos (design.md, decisión 2)
-- ---------------------------------------------------------------------------
-- Trata igual salir, ser expulsado y que la cuenta se borre en cascada. Al
-- borrar un grupo, sus miembros se borran en cascada y el trigger ya no
-- encuentra el grupo: no hace nada. Es security definer porque el borrado en
-- cascada desde auth.users puede llegar con otro rol.
create function private.on_group_member_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.groups where id = old.group_id) then
    return null;
  end if;

  if not exists (select 1 from public.group_members where group_id = old.group_id) then
    delete from public.groups where id = old.group_id;
    return null;
  end if;

  if old.is_admin then
    update public.group_members
       set is_admin = true
     where id = (select m.id
                   from public.group_members m
                  where m.group_id = old.group_id
                  order by m.joined_at, m.id
                  limit 1);
  end if;
  return null;
end;
$$;

create trigger on_group_member_deleted
  after delete on public.group_members
  for each row execute function private.on_group_member_deleted();

revoke execute on function private.on_group_member_deleted() from public;

-- ---------------------------------------------------------------------------
-- 3. Códigos (design.md, decisión 3)
-- ---------------------------------------------------------------------------
-- 6 letras al azar del alfabeto, sin sesgo: se descartan los bytes >= 230
-- (23 × 10).
create function private.new_group_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ';
  v_code text := '';
  v_bytes bytea;
  v_byte integer;
begin
  while char_length(v_code) < 6 loop
    v_bytes := extensions.gen_random_bytes(16);
    for i in 0 .. 15 loop
      v_byte := get_byte(v_bytes, i);
      if v_byte < 230 and char_length(v_code) < 6 then
        v_code := v_code || substr(v_alphabet, v_byte % 23 + 1, 1);
      end if;
    end loop;
  end loop;
  return v_code;
end;
$$;

-- Mayúsculas y sin espacios ni guiones. Devuelve null si no son 6 letras del
-- alfabeto.
create function private.normalize_group_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when v ~ '^[A-HJKMNP-Z]{6}$' then v end
    from (select upper(regexp_replace(coalesce(p_code, ''), '[\s-]', '', 'g')) as v) s;
$$;

revoke execute on function
  private.new_group_code(),
  private.normalize_group_code(text)
from public;

-- ---------------------------------------------------------------------------
-- 4. Comprobaciones comunes (design.md, decisión 4)
-- ---------------------------------------------------------------------------
-- Pertenencia de la cuenta al grupo; sin ella, not_a_member.
create function private.require_member(p_group_id bigint, p_uid uuid)
returns public.group_members
language plpgsql
stable
set search_path = ''
as $$
declare
  v_member public.group_members;
begin
  select * into v_member
    from public.group_members
   where group_id = p_group_id and user_id = p_uid;
  if not found then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  return v_member;
end;
$$;

-- Bloquea la fila de profiles del jugador (creándola sin nombre si no existe)
-- para serializar sus altas en grupos y contar sus pertenencias sin carreras.
create function private.lock_player(p_uid uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.profiles (user_id) values (p_uid) on conflict (user_id) do nothing;
  perform 1 from public.profiles where user_id = p_uid for update;
end;
$$;

-- Busca un grupo por código para una cuenta: { status, group_id?, name? }, con
-- status ok, member, not_found, banned, full, group_limit o too_many. Con
-- p_lock, bloquea el grupo (join_group) para que dos altas simultáneas no
-- pasen de 50 miembros.
create function private.group_access(p_uid uuid, p_code text, p_lock boolean)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz := private.bn_now();
  v_code text;
  v_group public.groups;
begin
  -- Un texto de más de 20 caracteres no puede ser un código: se descarta sin
  -- procesarlo ni contarlo como intento.
  if p_code is null or char_length(p_code) > 20 then
    return jsonb_build_object('status', 'not_found');
  end if;

  delete from public.group_join_failures
   where user_id = p_uid and failed_at <= v_now - interval '1 hour';
  if (select count(*) from public.group_join_failures where user_id = p_uid) >= 10 then
    return jsonb_build_object('status', 'too_many');
  end if;

  v_code := private.normalize_group_code(p_code);
  if v_code is not null then
    if p_lock then
      select * into v_group from public.groups where code = v_code for update;
    else
      select * into v_group from public.groups where code = v_code;
    end if;
  end if;
  if v_code is null or v_group.id is null then
    insert into public.group_join_failures (user_id, failed_at) values (p_uid, v_now);
    return jsonb_build_object('status', 'not_found');
  end if;

  if exists (select 1 from public.group_members
              where group_id = v_group.id and user_id = p_uid) then
    return jsonb_build_object('status', 'member', 'group_id', v_group.id);
  end if;
  if exists (select 1 from public.group_bans
              where group_id = v_group.id and user_id = p_uid) then
    return jsonb_build_object('status', 'banned');
  end if;
  if (select count(*) from public.group_members where group_id = v_group.id) >= 50 then
    return jsonb_build_object('status', 'full');
  end if;
  if (select count(*) from public.group_members where user_id = p_uid) >= 5 then
    return jsonb_build_object('status', 'group_limit');
  end if;
  return jsonb_build_object('status', 'ok', 'group_id', v_group.id, 'name', v_group.name);
end;
$$;

revoke execute on function
  private.require_member(bigint, uuid),
  private.lock_player(uuid),
  private.group_access(uuid, text, boolean)
from public;

-- Limpieza de los intentos fallidos de hace más de una hora de todas las
-- cuentas (cada búsqueda ya borra los suyos).
select cron.schedule(
  'purge-group-join-failures',
  '23 * * * *',
  $$delete from public.group_join_failures where failed_at < now() - interval '1 hour'$$
);

-- ---------------------------------------------------------------------------
-- 5. Funciones de los grupos (design.md, decisión 4)
-- ---------------------------------------------------------------------------
-- [{ id, name, members, nickname, is_admin }], por orden de entrada.
create function public.get_my_groups()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', g.id,
        'name', g.name,
        'members', (select count(*) from public.group_members m2 where m2.group_id = g.id),
        'nickname', m.nickname,
        'is_admin', m.is_admin
      )
      order by m.joined_at, m.id
    ),
    '[]'::jsonb
  )
    from public.group_members m
    join public.groups g on g.id = m.group_id
   where m.user_id = private.require_uid();
$$;

-- { status, group_id?, code? }: ok, invalid_group_name, invalid_length,
-- invalid_chars, reserved o group_limit. El creador queda como administrador.
create function public.create_group(p_name text, p_nickname text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_name jsonb := private.check_display_name(p_name, 30, false);
  v_nickname jsonb := private.check_display_name(p_nickname, 20);
  v_group public.groups;
begin
  if v_name ->> 'status' <> 'ok' then
    return jsonb_build_object('status', 'invalid_group_name');
  end if;
  if v_nickname ->> 'status' <> 'ok' then
    return jsonb_build_object('status', v_nickname ->> 'status');
  end if;

  perform private.lock_player(v_uid);
  if (select count(*) from public.group_members where user_id = v_uid) >= 5 then
    return jsonb_build_object('status', 'group_limit');
  end if;

  -- Un código repetido se reintenta, hasta 5 veces.
  for v_try in 1 .. 5 loop
    begin
      insert into public.groups (name, code)
      values (v_name ->> 'name', private.new_group_code())
      returning * into v_group;
      exit;
    exception when unique_violation then
      if v_try = 5 then
        raise;
      end if;
    end;
  end loop;

  insert into public.group_members (group_id, user_id, nickname, is_admin)
  values (v_group.id, v_uid, v_nickname ->> 'name', true);

  return jsonb_build_object('status', 'ok', 'group_id', v_group.id, 'code', v_group.code);
end;
$$;

-- Antes de unirse: { status, name?, group_id? }. Solo da el nombre del grupo
-- (ok) o su id si ya es miembro (member).
create function public.find_group(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_access jsonb := private.group_access(private.require_uid(), p_code, false);
begin
  return case v_access ->> 'status'
    when 'ok' then jsonb_build_object('status', 'ok', 'name', v_access ->> 'name')
    when 'member' then jsonb_build_object('status', 'member', 'group_id', (v_access ->> 'group_id')::bigint)
    else jsonb_build_object('status', v_access ->> 'status')
  end;
end;
$$;

-- { status, group_id? }: los de find_group, los del nombre y taken (nombre ya
-- usado en el grupo). Repite las comprobaciones con el grupo bloqueado.
create function public.join_group(p_code text, p_nickname text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_access jsonb;
  v_nickname jsonb;
  v_group_id bigint;
begin
  perform private.lock_player(v_uid);
  v_access := private.group_access(v_uid, p_code, true);
  if v_access ->> 'status' = 'member' then
    return jsonb_build_object('status', 'member', 'group_id', (v_access ->> 'group_id')::bigint);
  end if;
  if v_access ->> 'status' <> 'ok' then
    return jsonb_build_object('status', v_access ->> 'status');
  end if;
  v_group_id := (v_access ->> 'group_id')::bigint;

  v_nickname := private.check_display_name(p_nickname, 20);
  if v_nickname ->> 'status' <> 'ok' then
    return jsonb_build_object('status', v_nickname ->> 'status');
  end if;

  begin
    insert into public.group_members (group_id, user_id, nickname)
    values (v_group_id, v_uid, v_nickname ->> 'name');
  exception when unique_violation then
    return jsonb_build_object('status', 'taken');
  end;

  return jsonb_build_object('status', 'ok', 'group_id', v_group_id);
end;
$$;

-- { id, name, code, me: { member_id, nickname, is_admin },
--   members: [{ member_id, nickname, is_admin }] } (por orden de entrada).
create function public.get_group(p_group_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me public.group_members := private.require_member(p_group_id, private.require_uid());
begin
  return (
    select jsonb_build_object(
      'id', g.id,
      'name', g.name,
      'code', g.code,
      'me', jsonb_build_object(
        'member_id', v_me.id,
        'nickname', v_me.nickname,
        'is_admin', v_me.is_admin
      ),
      'members', (select jsonb_agg(
                           jsonb_build_object(
                             'member_id', m.id,
                             'nickname', m.nickname,
                             'is_admin', m.is_admin
                           )
                           order by m.joined_at, m.id)
                    from public.group_members m
                   where m.group_id = g.id)
    )
      from public.groups g
     where g.id = p_group_id
  );
end;
$$;

-- { status, nickname? }: ok, invalid_length, invalid_chars, reserved o taken.
create function public.set_group_nickname(p_group_id bigint, p_nickname text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.group_members := private.require_member(p_group_id, private.require_uid());
  v_nickname jsonb := private.check_display_name(p_nickname, 20);
begin
  if v_nickname ->> 'status' <> 'ok' then
    return jsonb_build_object('status', v_nickname ->> 'status');
  end if;
  if v_nickname ->> 'name' = v_me.nickname then
    return jsonb_build_object('status', 'ok', 'nickname', v_me.nickname);
  end if;

  begin
    update public.group_members set nickname = v_nickname ->> 'name' where id = v_me.id;
  exception when unique_violation then
    return jsonb_build_object('status', 'taken');
  end;
  return jsonb_build_object('status', 'ok', 'nickname', v_nickname ->> 'name');
end;
$$;

-- { status, name? }: ok, invalid_group_name o forbidden (no es administrador).
create function public.rename_group(p_group_id bigint, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.group_members := private.require_member(p_group_id, private.require_uid());
  v_name jsonb := private.check_display_name(p_name, 30, false);
begin
  if not v_me.is_admin then
    return jsonb_build_object('status', 'forbidden');
  end if;
  if v_name ->> 'status' <> 'ok' then
    return jsonb_build_object('status', 'invalid_group_name');
  end if;
  update public.groups set name = v_name ->> 'name' where id = p_group_id;
  return jsonb_build_object('status', 'ok', 'name', v_name ->> 'name');
end;
$$;

-- Sale del grupo. El trigger traspasa la administración o borra el grupo.
create function public.leave_group(p_group_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.group_members := private.require_member(p_group_id, private.require_uid());
begin
  delete from public.group_members where id = v_me.id;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- { status }: ok o forbidden. Borra la pertenencia y registra la expulsión en
-- la misma transacción. Un miembro que ya no está da ok sin hacer nada.
create function public.expel_member(p_group_id bigint, p_member_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me public.group_members := private.require_member(p_group_id, private.require_uid());
  v_target public.group_members;
begin
  if not v_me.is_admin or p_member_id = v_me.id then
    return jsonb_build_object('status', 'forbidden');
  end if;

  delete from public.group_members
   where id = p_member_id and group_id = p_group_id
  returning * into v_target;
  if v_target.id is not null then
    insert into public.group_bans (group_id, user_id)
    values (p_group_id, v_target.user_id)
    on conflict do nothing;
  end if;
  return jsonb_build_object('status', 'ok');
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Ranking del grupo (design.md, decisión 5)
-- ---------------------------------------------------------------------------
-- La misma forma que get_ranking, con los miembros y su nombre en el grupo, y
-- el id de la pertenencia en cada fila. Cuenta todo su historial.
create function public.get_group_ranking(p_group_id bigint, p_period text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_user_ids uuid[];
  v_names text[];
  v_keys text[];
  v_ids bigint[];
begin
  perform private.require_member(p_group_id, v_uid);

  select array_agg(user_id order by id),
         array_agg(nickname order by id),
         array_agg(nickname_key order by id),
         array_agg(id order by id)
    into v_user_ids, v_names, v_keys, v_ids
    from public.group_members
   where group_id = p_group_id;

  return private.leaderboard(p_period, v_uid, v_user_ids, v_names, v_keys, v_ids);
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Respuestas de una partida (design.md, decisión 6)
-- ---------------------------------------------------------------------------
-- Las preguntas cerradas de una partida con sus respuestas, en el orden en que
-- se dieron. Con p_detail, además la Reliquia de cada pregunta y el % de
-- jugadores de cada respuesta (el revelado propio de get_day_results). Sin
-- él, lo que se enseña de otro miembro del grupo.
create function private.play_questions(p_play_id bigint, p_detail boolean)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select jsonb_agg(
              jsonb_build_object(
                'position', q.position,
                'prompt', q.prompt,
                'points', qa.points,
                'answers', coalesce(
                  (select jsonb_agg(
                            jsonb_build_object(
                              'label', a.label,
                              'tier', a.tier,
                              'points', public.tier_points(a.tier)
                            )
                            || case when p_detail then jsonb_build_object(
                                 'percent', round(
                                   100.0 * (select count(*)
                                              from public.submissions s2
                                              join public.question_attempts qa2 on qa2.id = s2.attempt_id
                                             where s2.answer_id = a.id
                                               and qa2.closed_at is not null)
                                   / (select count(*)
                                        from public.question_attempts qa3
                                       where qa3.question_id = q.id
                                         and qa3.closed_at is not null)
                                 )::integer)
                               else '{}'::jsonb end
                            order by s.created_at, a.label
                          )
                     from public.submissions s
                     join public.answers a on a.id = s.answer_id
                    where s.attempt_id = qa.id),
                  '[]'::jsonb
                )
              )
              || case when p_detail then jsonb_build_object(
                   'reliquia', (select a.label from public.answers a
                                 where a.question_id = q.id and a.tier = 'reliquia'))
                 else '{}'::jsonb end
              order by q.position
            )
       from public.question_attempts qa
       join public.questions q on q.id = qa.question_id
      where qa.play_id = p_play_id
        and qa.closed_at is not null),
    '[]'::jsonb
  );
$$;

revoke execute on function private.play_questions(bigint, boolean) from public;

-- get_day_results pasa a usar private.play_questions, sin cambiar lo que
-- devuelve, para que el revelado y las respuestas del grupo no diverjan.
create or replace function public.get_day_results(p_date date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_date date := coalesce(p_date, private.active_date(v_uid));
  v_play public.plays;
begin
  select * into v_play
    from public.plays
   where user_id = v_uid and challenge_date = v_date;
  if not found then
    return null;
  end if;
  perform private.refresh_play(v_play.id);
  select * into v_play from public.plays where id = v_play.id;

  return jsonb_build_object(
    'challenge_date', v_date,
    'number', (select number from public.days where challenge_date = v_date),
    'provisional', public.current_challenge_date() <= v_date,
    'completed_at', v_play.completed_at,
    'total_points', v_play.total_points,
    'fact', private.play_fact(v_play),
    'questions', private.play_questions(v_play.id, true)
  );
end;
$$;

-- Partida del día de juego actual de una cuenta, puesta al día; null si no
-- hay.
create function private.today_play(p_uid uuid)
returns public.plays
language plpgsql
set search_path = ''
as $$
declare
  v_play public.plays;
begin
  select * into v_play
    from public.plays
   where user_id = p_uid and challenge_date = public.current_challenge_date();
  if not found then
    return null;
  end if;
  perform private.refresh_play(v_play.id);
  select * into v_play from public.plays where id = v_play.id;
  return v_play;
end;
$$;

revoke execute on function private.today_play(uuid) from public;

-- { status, questions? }: ok, locked (quien pregunta no ha terminado hoy) o
-- not_played (el miembro no ha terminado hoy). Siempre el día de juego
-- actual: no se puede elegir otro.
create function public.get_member_answers(p_group_id bigint, p_member_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_target uuid;
  v_play public.plays;
begin
  perform private.require_member(p_group_id, v_uid);
  select user_id into v_target
    from public.group_members
   where id = p_member_id and group_id = p_group_id;
  if not found then
    raise exception 'member_not_found' using errcode = '22023';
  end if;

  v_play := private.today_play(v_uid);
  if v_play.completed_at is null then
    return jsonb_build_object('status', 'locked');
  end if;

  v_play := private.today_play(v_target);
  if v_play.completed_at is null then
    return jsonb_build_object('status', 'not_played');
  end if;

  return jsonb_build_object('status', 'ok', 'questions', private.play_questions(v_play.id, false));
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Permisos (spec platform-security)
-- ---------------------------------------------------------------------------
revoke execute on function
  public.get_my_groups(),
  public.create_group(text, text),
  public.find_group(text),
  public.join_group(text, text),
  public.get_group(bigint),
  public.set_group_nickname(bigint, text),
  public.rename_group(bigint, text),
  public.leave_group(bigint),
  public.expel_member(bigint, bigint),
  public.get_group_ranking(bigint, text),
  public.get_member_answers(bigint, bigint)
from public, anon;
grant execute on function
  public.get_my_groups(),
  public.create_group(text, text),
  public.find_group(text),
  public.join_group(text, text),
  public.get_group(bigint),
  public.set_group_nickname(bigint, text),
  public.rename_group(bigint, text),
  public.leave_group(bigint),
  public.expel_member(bigint, bigint),
  public.get_group_ranking(bigint, text),
  public.get_member_answers(bigint, bigint)
to authenticated;
