-- Hechos del año (cambio hechos-historicos-con-foto; specs year-facts y
-- time-travel-results): carga con content_upsert_year_facts, hecho fijo por
-- partida en get_day_results y créditos por década con content_image_credits.
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);
\ir helpers/game.psql

select is(private.min_year(), 1800, 'el año mínimo del viaje es 1800 (igual que MIN_YEAR del cliente)');

-- Carga --------------------------------------------------------------------------
create function pg_temp.fact(p_id text, p_text text, p_image boolean) returns jsonb
language sql as $$
  select jsonb_build_object(
    'id', p_id, 'text', p_text, 'category', 'musica', 'scope', 'espana',
    'more_info', 'https://es.wikipedia.org/wiki/' || p_id,
    'image', case when p_image then jsonb_build_object(
      'path', left(p_id, 4) || '/' || p_id || '-abcd1234.webp', 'width', 960, 'height', 640,
      'alt', 'Foto de ' || p_text, 'author', 'Autora ' || p_id, 'license', 'CC BY-SA 4.0',
      'license_url', 'https://creativecommons.org/licenses/by-sa/4.0/',
      'page_url', 'https://commons.wikimedia.org/wiki/File:' || p_id || '.jpg') end)
$$;

select is(
  public.content_upsert_year_facts(1990::smallint, jsonb_build_array(
    pg_temp.fact('1990-01', 'Hecho uno de 1990', true),
    pg_temp.fact('1990-02', 'Hecho dos de 1990', false))),
  '{"changed": 2, "deleted": 0}'::jsonb,
  'la carga inserta los hechos de un año'
);
select is(
  public.content_upsert_year_facts(1990::smallint, jsonb_build_array(
    pg_temp.fact('1990-01', 'Hecho uno de 1990', true),
    pg_temp.fact('1990-02', 'Hecho dos de 1990', false))),
  '{"changed": 0, "deleted": 0}'::jsonb,
  'repetir la carga con los mismos datos no cambia nada'
);
select public.content_upsert_year_facts(1800::smallint, jsonb_build_array(
  pg_temp.fact('1800-01', 'Hecho de 1800', false)));
select public.content_upsert_year_facts(1985::smallint, jsonb_build_array(
  pg_temp.fact('1985-01', 'Hecho de 1985', true),
  pg_temp.fact('1985-02', 'Otro de 1985', false)));

select throws_like(
  $$select public.content_upsert_year_facts(1799::smallint, '[]'::jsonb)$$,
  'content_invalid%',
  'no acepta años anteriores a 1800'
);
select throws_ok(
  $$select public.content_upsert_year_facts(1990::smallint,
      jsonb_build_array(pg_temp.fact('1990-01', 'x', true) #- '{image,author}'))$$,
  '23514', null,
  'una imagen CC BY-SA sin autor no se carga'
);
select throws_like(
  $$select public.content_upsert_year_facts(1990::smallint,
      jsonb_build_array(pg_temp.fact('1991-01', 'x', false)))$$,
  'content_invalid%',
  'el id de un hecho tiene que empezar por su año'
);
select throws_like(
  $$select public.content_upsert_year_facts(1990::smallint,
      jsonb_build_array(pg_temp.fact('1985-01', 'Reescrito', false)))$$,
  'content_invalid%',
  'no acepta el id de un hecho que ya existe en otro año'
);
select is((select text from public.year_facts where id = '1985-01'), 'Hecho de 1985',
          'y el hecho del otro año no cambia');

-- Hecho de la partida ----------------------------------------------------------------
-- ana: 21 + 19 + 0 = 40 puntos el 2030-03-11 → destino 1990.
select pg_temp.login('ana');
select pg_temp.play_question(1, '2030-03-11 10:00 Europe/Madrid', array['Dedal', 'Pañuelo', 'Carta', 'Mechero']);
select pg_temp.play_question(2, '2030-03-11 10:01 Europe/Madrid', array['Dedal', 'Pañuelo', 'Cartera', 'Teléfono']);
select pg_temp.at('2030-03-11 10:02 Europe/Madrid');
select is(public.get_day_results('2030-03-11') -> 'fact', 'null'::jsonb, 'sin completar la partida no hay hecho');
select pg_temp.play_question(3, '2030-03-11 10:02 Europe/Madrid', array[]::text[]);

select public.get_day_results('2030-03-11') -> 'fact' as f1 \gset
select is(((:'f1'::jsonb) ->> 'year')::integer, 1990, 'con 40 puntos en 2030 el hecho es de 1990');
select ok((:'f1'::jsonb) ->> 'id' in ('1990-01', '1990-02'), 'es uno de los hechos publicados de ese año');
select is(
  (select array_agg(k order by k) from jsonb_object_keys(:'f1'::jsonb) k),
  array['category', 'id', 'image', 'more_info', 'text', 'year'],
  'el hecho no lleva autor ni licencia'
);
select is(public.get_day_results('2030-03-11') -> 'fact', :'f1'::jsonb, 'una segunda lectura devuelve el mismo hecho');

select pg_temp.as_admin();
select public.content_upsert_year_facts(1990::smallint, jsonb_build_array(
  pg_temp.fact('1990-01', 'Hecho uno de 1990', true),
  pg_temp.fact('1990-02', 'Hecho dos de 1990', false),
  pg_temp.fact('1990-03', 'Hecho tres de 1990', true),
  pg_temp.fact('1990-04', 'Hecho cuatro de 1990', true)));
select pg_temp.login('ana');
select is(public.get_day_results('2030-03-11') ->> 'fact', :'f1',
          'tras publicar más hechos del año sigue siendo el mismo');

-- Se retira el hecho asociado: se elige otro del mismo año y queda fijo.
select pg_temp.as_admin();
select public.content_upsert_year_facts(1990::smallint, (
  select jsonb_agg(f)
    from jsonb_array_elements(jsonb_build_array(
      pg_temp.fact('1990-01', 'Hecho uno de 1990', true),
      pg_temp.fact('1990-02', 'Hecho dos de 1990', false),
      pg_temp.fact('1990-03', 'Hecho tres de 1990', true),
      pg_temp.fact('1990-04', 'Hecho cuatro de 1990', true))) f
   where f ->> 'id' <> (:'f1'::jsonb) ->> 'id'));
select is((select fact_id from public.plays where user_id = pg_temp.uid('ana')), null,
          'al retirar el hecho, la partida se queda sin él');
select pg_temp.login('ana');
select public.get_day_results('2030-03-11') -> 'fact' as f2 \gset
select ok(
  (:'f2'::jsonb) ->> 'year' = '1990' and (:'f2'::jsonb) ->> 'id' <> (:'f1'::jsonb) ->> 'id',
  'se elige otro hecho del mismo año'
);
select is(public.get_day_results('2030-03-11') -> 'fact', :'f2'::jsonb, 'y el nuevo queda fijo');
select pg_temp.as_admin();
select is((select fact_id from public.plays where user_id = pg_temp.uid('ana')), (:'f2'::jsonb) ->> 'id',
          'el hecho queda guardado en la partida');

-- Con más puntos que años hasta 1800, el destino es 1800.
update public.plays set total_points = 250 where user_id = pg_temp.uid('ana');
select pg_temp.login('ana');
select is(public.get_day_results('2030-03-11') #>> '{fact,id}', '1800-01',
          'con 250 puntos en 2030 el hecho es de 1800');
select is(public.get_day_results('2030-03-11') #> '{fact,image}', 'null'::jsonb,
          'un hecho sin imagen devuelve image null');

-- Un año sin hechos: null.
select pg_temp.as_admin();
update public.plays set total_points = 41 where user_id = pg_temp.uid('ana');
select pg_temp.login('ana');
select is(public.get_day_results('2030-03-11') -> 'fact', 'null'::jsonb, 'un año sin hechos devuelve fact null');

-- Destino posterior al último año con hechos (1990 en estos datos): hecho de ese año.
select pg_temp.as_admin();
update public.plays set total_points = 0 where user_id = pg_temp.uid('ana');
select pg_temp.login('ana');
select is((public.get_day_results('2030-03-11') #>> '{fact,year}')::integer, 1990,
          'con 0 puntos en 2030 el hecho es del último año con hechos');
select has_index('public', 'plays', 'plays_fact_id_idx', array['fact_id'],
                 'plays.fact_id tiene índice para el borrado de hechos');

-- Créditos (solo la clave secreta; content:facts:push los publica en el bucket)
select pg_temp.logout();
select throws_ok($$select public.content_image_credits(1980::smallint)$$, '42501', null,
                 'anon no puede pedir los créditos a la base de datos');
select pg_temp.login('beto');
select throws_ok($$select public.content_image_credits(1980::smallint)$$, '42501', null,
                 'authenticated no puede pedir los créditos a la base de datos');
select pg_temp.as_admin();
select is(
  public.content_image_credits(1980::smallint),
  '[{"year": 1985, "text": "Hecho de 1985", "author": "Autora 1985-01", "license": "CC BY-SA 4.0",
     "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
     "page_url": "https://commons.wikimedia.org/wiki/File:1985-01.jpg"}]'::jsonb,
  'la década 1980 solo devuelve los hechos con imagen de 1980-1989'
);
select count(*)::integer as with_image from public.year_facts
 where year between 1990 and 1999 and image_path is not null \gset
select is(jsonb_array_length(public.content_image_credits(1990::smallint)), :with_image,
          'cuenta solo los hechos con imagen de la década');
select is(public.content_image_credits(1870::smallint), '[]'::jsonb, 'una década sin imágenes devuelve una lista vacía');
select throws_ok($$select public.content_image_credits(1985::smallint)$$, '22023', null,
                 'la década tiene que ser múltiplo de 10');
select is(
  (select allowed_mime_types from storage.buckets where id = 'year-facts'),
  array['image/webp', 'application/json'],
  'el bucket solo admite imágenes WebP y los ficheros JSON de créditos'
);

-- Carga: borra los hechos que faltan ----------------------------------------------
select pg_temp.as_admin();
select is(
  public.content_upsert_year_facts(1985::smallint, jsonb_build_array(pg_temp.fact('1985-01', 'Hecho de 1985', true))),
  '{"changed": 0, "deleted": 1}'::jsonb,
  'la carga borra los hechos del año que ya no vienen'
);

select * from finish();
rollback;
