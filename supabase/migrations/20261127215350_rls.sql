-- RLS (design.md, decisión 1): el cliente solo accede a los datos a través de
-- las funciones RPC (SECURITY DEFINER). Para anon y authenticated:
--   1. se retiran todos los privilegios sobre las tablas, así que cualquier
--      consulta directa falla con "permission denied" (42501), y
--   2. se activa RLS sin políticas, como segunda barrera: aunque alguien
--      concediera privilegios por error, no vería ninguna fila.
-- service_role (content:push) conserva sus privilegios y no está sujeto a RLS.

alter table public.days enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.plays enable row level security;
alter table public.question_attempts enable row level security;
alter table public.submissions enable row level security;

revoke all on table
  public.days,
  public.questions,
  public.answers,
  public.plays,
  public.question_attempts,
  public.submissions
from anon, authenticated;
