-- Esquema base de Back to Nostalgia (design.md, decisión 2).
-- Toda la lógica de juego vive en funciones RPC; estas tablas no se leen
-- directamente desde el cliente (ver la migración de RLS).

-- ---------------------------------------------------------------------------
-- Rareza
-- ---------------------------------------------------------------------------

create type public.tier as enum ('siempre', 'ayer', 'retro', 'vintage', 'reliquia');

comment on type public.tier is
  'Rareza fija de una respuesta: Lo de siempre (1), De ayer (2), Retro (3), Vintage (5), Reliquia (10).';

create function public.tier_points(t public.tier)
returns integer
language sql
immutable
strict
parallel safe
set search_path = ''
as $$
  select case t
    when 'siempre'  then 1
    when 'ayer'     then 2
    when 'retro'    then 3
    when 'vintage'  then 5
    when 'reliquia' then 10
  end;
$$;

-- ---------------------------------------------------------------------------
-- Normalización (design.md, decisión 5)
-- ---------------------------------------------------------------------------
-- Ignora mayúsculas, tildes (aguda, grave, circunfleja) y diéresis, y los
-- espacios al inicio, al final y repetidos. Conserva la ñ ("año" ≠ "ano").
-- Las vocales acentuadas se traducen antes de lower() para no depender del
-- LC_CTYPE de la base de datos. src/domain/normalize.ts debe dar los mismos
-- resultados (misma batería de casos que supabase/tests/schema_test.sql).

create function public.bn_normalize(input text)
returns text
language sql
immutable
strict
parallel safe
set search_path = ''
as $$
  select btrim(
    regexp_replace(
      lower(
        translate(
          input,
          'ÁÀÂÄáàâäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÖóòôöÚÙÛÜúùûüÑ',
          'aaaaaaaaeeeeeeeeiiiiiiiioooooooouuuuuuuuñ'
        )
      ),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Contenido
-- ---------------------------------------------------------------------------

create table public.days (
  challenge_date date primary key,
  number integer not null unique check (number > 0)
);

comment on table public.days is 'Un día de juego y su número correlativo (#12).';

create table public.questions (
  id bigint generated always as identity primary key,
  challenge_date date not null references public.days (challenge_date) on delete cascade,
  position smallint not null check (position between 1 and 3),
  prompt text not null check (btrim(prompt) <> ''),
  unique (challenge_date, position)
);

create table public.answers (
  id bigint generated always as identity primary key,
  question_id bigint not null references public.questions (id) on delete cascade,
  label text not null,
  normalized text generated always as (public.bn_normalize(label)) stored,
  tier public.tier not null,
  check (normalized <> ''),
  unique (question_id, normalized)
);

comment on table public.answers is
  'Lista cerrada de respuestas con su rareza. Secreta: nunca se expone al cliente.';

-- Como mucho una Reliquia por pregunta. Que haya exactamente una lo comprueba
-- además la carga del contenido (content:check).
create unique index answers_one_reliquia_per_question
  on public.answers (question_id)
  where tier = 'reliquia';

-- ---------------------------------------------------------------------------
-- Partidas
-- ---------------------------------------------------------------------------

create table public.plays (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_date date not null references public.days (challenge_date),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  total_points integer check (total_points >= 0),
  unique (user_id, challenge_date)
);

create table public.question_attempts (
  id bigint generated always as identity primary key,
  play_id bigint not null references public.plays (id) on delete cascade,
  question_id bigint not null references public.questions (id),
  reading_ends_at timestamptz not null,
  ends_at timestamptz not null,
  closed_at timestamptz,
  points integer check (points >= 0),
  check (ends_at > reading_ends_at),
  unique (play_id, question_id)
);

create index question_attempts_question_id_idx on public.question_attempts (question_id);

-- La clave primaria impide dar dos veces la misma respuesta en un intento,
-- incluso con peticiones concurrentes.
create table public.submissions (
  attempt_id bigint not null references public.question_attempts (id) on delete cascade,
  answer_id bigint not null references public.answers (id),
  created_at timestamptz not null default now(),
  primary key (attempt_id, answer_id)
);

create index submissions_answer_id_idx on public.submissions (answer_id);
