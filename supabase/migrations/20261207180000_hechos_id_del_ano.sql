-- Carga de los hechos: cada id tiene que ser del año que se carga (spec
-- year-facts, "Carga de los hechos"). Sin esta comprobación, un id que ya
-- existe en otro año entraba por "on conflict (id) do update" y reescribía el
-- hecho de ese otro año.
--
-- Igual que en 20261206122548_hechos_del_ano.sql, salvo la comprobación de los
-- ids antes de borrar o escribir nada.

create or replace function public.content_upsert_year_facts(p_year smallint, p_facts jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changed integer;
  v_deleted integer;
  v_other text;
begin
  if p_year is null or p_year < private.min_year() then
    raise exception 'content_invalid: el año % es anterior a %', p_year, private.min_year();
  end if;
  if jsonb_typeof(p_facts) is distinct from 'array' then
    raise exception 'content_invalid: los hechos de % deben ser un array', p_year;
  end if;
  select f ->> 'id' into v_other
    from jsonb_array_elements(p_facts) f
   where left(f ->> 'id', 5) is distinct from p_year::text || '-'
   limit 1;
  if found then
    raise exception 'content_invalid: el hecho % no es de %', v_other, p_year;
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
