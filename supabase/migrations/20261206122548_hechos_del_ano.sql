-- Hechos históricos del año de destino (cambio hechos-historicos-con-foto;
-- specs year-facts, time-travel-results y platform-security):
--   1. private.min_year(): año mínimo del viaje (1800), el mismo que MIN_YEAR
--      en src/domain/yearTravel.ts.
--   2. Tabla year_facts y bucket público year-facts para sus imágenes.
--   3. plays.fact_id: el hecho que se muestra en la pantalla final de la
--      partida, elegido una vez y fijo desde entonces.
--   4. content_upsert_year_facts: carga de los hechos de un año (solo la
--      clave secreta, desde pnpm content:facts:push).
--   5. get_day_results devuelve el hecho de la partida.
--   6. content_image_credits: créditos de las imágenes de una década, que
--      content:facts:push publica como JSON en el bucket (los lee /creditos
--      sin sesión).

-- ---------------------------------------------------------------------------
-- 1. Año mínimo del viaje
-- ---------------------------------------------------------------------------
-- Si cambia, hay que cambiar también MIN_YEAR en src/domain/yearTravel.ts:
-- los tests de los dos lados comprueban el valor (design.md, decisión 5).

create function private.min_year()
returns integer
language sql
immutable
set search_path = ''
as $$ select 1800 $$;

-- ---------------------------------------------------------------------------
-- 2. Hechos e imágenes
-- ---------------------------------------------------------------------------
-- El id ("1934-03") es estable: lo usan las partidas que ya tienen asociado
-- el hecho. Si un hecho tiene imagen, tiene todos sus datos; el autor es
-- obligatorio en las licencias CC BY y CC BY-SA. No es secreta, pero el
-- cliente solo la lee a través de get_day_results y de los ficheros de créditos.

create table public.year_facts (
  id text primary key check (id ~ '^[0-9]{4}-[0-9]{2}$'),
  year smallint not null check (year >= 1800),
  text text not null check (char_length(btrim(text)) between 1 and 200),
  category text not null
    check (category in ('ciencia', 'tecnologia', 'arte', 'musica', 'cine', 'deporte', 'vida')),
  scope text not null check (scope in ('espana', 'latinoamerica', 'internacional')),
  more_info text not null check (more_info like 'https://%'),
  image_path text unique,
  image_width integer check (image_width > 0),
  image_height integer check (image_height > 0),
  image_alt text check (char_length(btrim(image_alt)) > 0),
  image_author text,
  image_license text,
  image_license_url text check (image_license_url like 'https://%'),
  image_page_url text check (image_page_url like 'https://%'),
  check (left(id, 4)::smallint = year),
  check (
    (image_path is null) = (image_width is null)
    and (image_path is null) = (image_height is null)
    and (image_path is null) = (image_alt is null)
    and (image_path is null) = (image_license is null)
    and (image_path is null) = (image_page_url is null)
  ),
  check (image_license is null or image_license not like 'CC BY%' or image_author is not null)
);

create index year_facts_year_idx on public.year_facts (year);

comment on table public.year_facts is
  'Hechos históricos positivos por año para la pantalla final. Se cargan con content_upsert_year_facts.';

alter table public.year_facts enable row level security;
revoke all on table public.year_facts from anon, authenticated;

-- Imágenes ya preparadas (WebP, máximo 960 px) y créditos por década
-- (credits/AAAA0.json), los dos de pnpm content:facts:push. Lectura pública
-- por URL; sin políticas en storage.objects, solo la clave secreta puede subir
-- o borrar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('year-facts', 'year-facts', true, 1048576, array['image/webp', 'application/json'])
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Hecho de cada partida
-- ---------------------------------------------------------------------------
-- Si el hecho se retira del contenido, la partida se queda sin él y
-- get_day_results elige otro del mismo año en la siguiente lectura.

alter table public.plays
  add column fact_id text references public.year_facts (id) on delete set null;

-- ---------------------------------------------------------------------------
-- 4. Carga de los hechos de un año
-- ---------------------------------------------------------------------------
-- p_facts: array de hechos ya revisados, con la forma
--   {id, text, category, scope, more_info,
--    image: null | {path, width, height, alt, author, license, license_url, page_url}}
-- Inserta o actualiza los hechos y borra los del año que no vienen. Devuelve
-- cuántos hechos han cambiado y cuántos se han borrado; repetir la carga con
-- los mismos datos devuelve 0 y 0.

create function public.content_upsert_year_facts(p_year smallint, p_facts jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changed integer;
  v_deleted integer;
begin
  if p_year is null or p_year < private.min_year() then
    raise exception 'content_invalid: el año % es anterior a %', p_year, private.min_year();
  end if;
  if jsonb_typeof(p_facts) is distinct from 'array' then
    raise exception 'content_invalid: los hechos de % deben ser un array', p_year;
  end if;

  delete from public.year_facts yf
   where yf.year = p_year
     and not exists (select 1 from jsonb_array_elements(p_facts) f where f ->> 'id' = yf.id);
  get diagnostics v_deleted = row_count;

  insert into public.year_facts as yf (
    id, year, text, category, scope, more_info,
    image_path, image_width, image_height, image_alt,
    image_author, image_license, image_license_url, image_page_url
  )
  select f ->> 'id', p_year, f ->> 'text', f ->> 'category', f ->> 'scope', f ->> 'more_info',
         i ->> 'path', (i ->> 'width')::integer, (i ->> 'height')::integer, i ->> 'alt',
         i ->> 'author', i ->> 'license', i ->> 'license_url', i ->> 'page_url'
    from jsonb_array_elements(p_facts) f
    cross join lateral (select nullif(f -> 'image', 'null'::jsonb) as i) img
  on conflict (id) do update
     set text = excluded.text,
         category = excluded.category,
         scope = excluded.scope,
         more_info = excluded.more_info,
         image_path = excluded.image_path,
         image_width = excluded.image_width,
         image_height = excluded.image_height,
         image_alt = excluded.image_alt,
         image_author = excluded.image_author,
         image_license = excluded.image_license,
         image_license_url = excluded.image_license_url,
         image_page_url = excluded.image_page_url
   where (yf.text, yf.category, yf.scope, yf.more_info,
          yf.image_path, yf.image_width, yf.image_height, yf.image_alt,
          yf.image_author, yf.image_license, yf.image_license_url, yf.image_page_url)
         is distinct from
         (excluded.text, excluded.category, excluded.scope, excluded.more_info,
          excluded.image_path, excluded.image_width, excluded.image_height, excluded.image_alt,
          excluded.image_author, excluded.image_license, excluded.image_license_url,
          excluded.image_page_url);
  get diagnostics v_changed = row_count;

  return jsonb_build_object('changed', v_changed, 'deleted', v_deleted);
end;
$$;

revoke execute on function public.content_upsert_year_facts(smallint, jsonb) from public, anon, authenticated;
grant execute on function public.content_upsert_year_facts(smallint, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- 5. Hecho de la partida en get_day_results
-- ---------------------------------------------------------------------------
-- Con la partida completada, el año de destino es el año del reto menos los
-- puntos, sin bajar de private.min_year(). Si la partida no tiene hecho, o
-- tiene uno de otro año, se elige uno al azar de ese año y se guarda. La fila
-- de la partida ya está bloqueada por private.refresh_play (for update), así
-- que dos lecturas a la vez no eligen hechos distintos. Devuelve null si la
-- partida no está completada o el año no tiene hechos. Sin autor ni licencia:
-- esos datos solo salen en los créditos.

create function private.play_fact(p_play public.plays)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_year integer;
  v_fact public.year_facts;
begin
  if p_play.completed_at is null then
    return null;
  end if;
  v_year := greatest(
    private.min_year(),
    extract(year from p_play.challenge_date)::integer - coalesce(p_play.total_points, 0)
  );

  select * into v_fact
    from public.year_facts
   where id = p_play.fact_id and year = v_year;
  if not found then
    select * into v_fact
      from public.year_facts
     where year = v_year
     order by random()
     limit 1;
    if not found then
      return null;
    end if;
    update public.plays set fact_id = v_fact.id where id = p_play.id;
  end if;

  return jsonb_build_object(
    'id', v_fact.id,
    'year', v_fact.year,
    'text', v_fact.text,
    'category', v_fact.category,
    'more_info', v_fact.more_info,
    'image', case
      when v_fact.image_path is null then null
      else jsonb_build_object(
        'path', v_fact.image_path,
        'width', v_fact.image_width,
        'height', v_fact.image_height,
        'alt', v_fact.image_alt
      )
    end
  );
end;
$$;

revoke execute on function private.play_fact(public.plays) from public;

-- Igual que en 20261127230300_results_and_stats.sql, más el campo fact.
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
    'questions', coalesce(
      (select jsonb_agg(
                jsonb_build_object(
                  'position', q.position,
                  'prompt', q.prompt,
                  'points', qa.points,
                  'reliquia', (select a.label from public.answers a
                                where a.question_id = q.id and a.tier = 'reliquia'),
                  'answers', coalesce(
                    (select jsonb_agg(
                              jsonb_build_object(
                                'label', a.label,
                                'tier', a.tier,
                                'points', public.tier_points(a.tier),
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
                                )::integer
                              )
                              order by s.created_at, a.label
                            )
                       from public.submissions s
                       join public.answers a on a.id = s.answer_id
                      where s.attempt_id = qa.id),
                    '[]'::jsonb
                  )
                )
                order by q.position
              )
         from public.question_attempts qa
         join public.questions q on q.id = qa.question_id
        where qa.play_id = v_play.id
          and qa.closed_at is not null),
      '[]'::jsonb
    )
  );
end;
$$;

revoke execute on function public.get_day_results(date) from public, anon;
grant execute on function public.get_day_results(date) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Créditos de las imágenes
-- ---------------------------------------------------------------------------
-- Los hechos con imagen de la década p_decade (1980 → 1980-1989), ordenados
-- por año, con el autor, la licencia y la página de origen de la imagen. Solo
-- la clave secreta: content:facts:push la llama tras cargar los hechos y sube
-- el resultado a credits/<década>.json, que la página /creditos lee sin sesión
-- (anon no ejecuta ninguna función; spec platform-security).

create function public.content_image_credits(p_decade smallint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_decade is null or p_decade % 10 <> 0 then
    raise exception 'invalid_decade' using errcode = '22023';
  end if;

  return coalesce(
    (select jsonb_agg(
              jsonb_build_object(
                'year', yf.year,
                'text', yf.text,
                'author', yf.image_author,
                'license', yf.image_license,
                'license_url', yf.image_license_url,
                'page_url', yf.image_page_url
              )
              order by yf.year, yf.id
            )
       from public.year_facts yf
      where yf.year between p_decade and p_decade + 9
        and yf.image_path is not null),
    '[]'::jsonb
  );
end;
$$;

revoke execute on function public.content_image_credits(smallint) from public, anon, authenticated;
grant execute on function public.content_image_credits(smallint) to service_role;
