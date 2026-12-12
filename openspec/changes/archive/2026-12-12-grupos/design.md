# Design

## Context

- **Depende de `ranking-global`**, que deja hechas estas piezas:
  - `public.profiles` con el nombre del ranking;
  - la validación de nombres en el servidor (formato, `bn_normalize` para la unicidad, `private.reserved_usernames`) y en el cliente (`src/domain/username.ts`);
  - `private.period_bounds` y `private.leaderboard`, que calculan cualquier clasificación a partir de un periodo y un conjunto de participantes con nombre;
  - `RankingPage`, con la tabla, las pestañas y los estados;
  - `GameApi` con las llamadas del ranking.
- **Patrón de la API.** RPC `security definer` con `private.require_uid()`, tablas sin privilegios para `anon` y `authenticated` y con RLS sin políticas, y `api_surface_test.sql` con la lista exacta de funciones.
- **Borrado.** `delete_my_account` y la purga por inactividad borran de `auth.users`. Lo que cuelga con `on delete cascade` se borra con la cuenta.
- **Revelado.** `get_day_results` ya construye, para el propio jugador, las respuestas de un día con su rareza y sus puntos. Las respuestas de los miembros reutilizan esa forma.
- **Identidad.** La crea `ensurePlayer` (o equivalente) de `AuthProvider` al pulsar "Jugar". "Continuar" en la invitación usará la misma vía.

## Goals / Non-Goals

**Goals:**
- Los grupos reutilizan el cálculo del ranking y la validación de nombres sin duplicarlos.
- Toda comprobación de pertenencia, administración y "ya has terminado hoy" se hace en el servidor.
- El cliente nunca recibe identificadores de usuario (`uuid`) de otros jugadores. Los miembros se identifican por un id opaco de pertenencia.

**Non-Goals:**
- Tiempo real (suscripciones) en el ranking o en la lista de miembros.
- Cambiar el código de un grupo o transferir la administración a mano.

## Decisions

### 1. Modelo de datos

```sql
create table public.groups (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 3 and 30),
  code text not null unique check (code ~ '^[A-HJKMNP-Z]{6}$'),  -- sin I, L, O
  created_at timestamptz not null default now()
);

create table public.group_members (
  id bigint generated always as identity primary key,  -- id opaco que ve el cliente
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

create table public.group_join_failures (
  user_id uuid not null references auth.users (id) on delete cascade,
  failed_at timestamptz not null
);
create index group_join_failures_user on public.group_join_failures (user_id, failed_at);
```

- El administrador es un `boolean` en la pertenencia, con un índice único parcial que impide tener dos. Si estuviera como columna `owner_id` en `groups`, chocaría con el `on delete cascade` al borrar la cuenta del administrador.
- Las expulsiones quedan en `group_bans` y se borran con la cuenta del expulsado o con el grupo.
- `group_join_failures` registra solo los fallos. Un trabajo diario de `pg_cron` (o el propio `join_group`) borra los de hace más de una hora.

### 2. Traspaso de la administración y grupos vacíos

Un trigger `after delete` en `group_members` (`private.on_group_member_deleted`) trata por igual salir, ser expulsado y que la cuenta se borre en cascada:

- si el grupo se ha quedado sin miembros, lo borra (el código deja de servir);
- si el borrado era el administrador, marca `is_admin` al miembro con menor `joined_at` (y menor `id` en caso de empate).

Al borrar el grupo en cascada también se borran sus miembros, y el trigger vuelve a saltar sin encontrar el grupo. La función lo comprueba y no hace nada.

*Alternativa descartada:* traspasar la administración dentro de `leave_group`. No cubriría el borrado de la cuenta ni la purga por inactividad, que no pasan por esa función.

### 3. Códigos

- 6 letras del alfabeto `ABCDEFGHJKMNPQRSTUVWXYZ` (23 letras, sin I, L ni O), es decir, 23⁶ ≈ 1,5 × 10⁸ códigos.
- Se generan en el servidor con `gen_random_bytes`, descartando los bytes que causarían sesgo. Si el código ya existe, se reintenta hasta 5 veces.
- **Normalización** (en el servidor y en `src/domain/groupCode.ts`): pasar a mayúsculas y quitar espacios y guiones. Con 6 letras del alfabeto, se busca. Con cualquier otra cosa, se responde "no existe" sin contar como intento fallido si tiene más de 20 caracteres, y sin procesarlo.
- **Contra la fuerza bruta:** 10 fallos por hora y cuenta (spec `platform-security`). Con identidades de usar y tirar, un atacante sigue necesitando del orden de 10⁷ identidades para recorrer el 10 % del espacio. Supabase limita además las altas anónimas por IP.
- **Enlace:** `/grupos/unirse/<CÓDIGO>`, con las 6 letras sin guion.

### 4. RPC

Todas se ejecutan con `authenticated` y usan `private.require_uid()`. Las que reciben `p_group_id` comprueban la pertenencia con `private.require_member(p_group_id)`, que lanza `not_a_member`.

| Función | Devuelve / hace |
|---|---|
| `get_my_groups()` | `[{ id, name, members, nickname, is_admin }]` |
| `create_group(p_name, p_nickname)` | `{ status, group_id?, code? }`: `ok`, `invalid_group_name`, `invalid_length`, `invalid_chars`, `reserved` o `group_limit` |
| `find_group(p_code)` | `{ status, name?, group_id? }`: `ok`, `member` (ya es miembro), `not_found`, `banned`, `full`, `group_limit` o `too_many` |
| `join_group(p_code, p_nickname)` | `{ status, group_id? }`: los de `find_group` más los del nombre y `taken` |
| `get_group(p_group_id)` | `{ id, name, code, me: { member_id, nickname, is_admin }, members: [{ member_id, nickname, is_admin }] }` |
| `get_group_ranking(p_group_id, p_period)` | La misma forma que `get_ranking`, con `member_id` en cada fila |
| `get_member_answers(p_group_id, p_member_id)` | `{ status, questions? }`: `ok`, `locked` (no has terminado hoy) o `not_played` |
| `set_group_nickname(p_group_id, p_nickname)` | `{ status }` con los del nombre y `taken` |
| `rename_group(p_group_id, p_name)` | `{ status }`: `ok`, `invalid_group_name` o `forbidden` |
| `leave_group(p_group_id)` | `{ status: 'ok' }` |
| `expel_member(p_group_id, p_member_id)` | `{ status }`: `ok` o `forbidden`. Borra la pertenencia e inserta en `group_bans` en la misma transacción |

- **Validación de nombres:** `ranking-global` deja la validación en una función interna, `private.check_display_name(text) returns text`, que devuelve el `status` o null y la usan tanto `set_username` como estas funciones. Si `ranking-global` la dejó dentro de `set_username`, la tarea 1.2 la extrae sin cambiar su comportamiento.
- **Nombre del grupo:** mismo juego de caracteres, de 3 a 30.
- `join_group` repite las comprobaciones de `find_group` dentro de la transacción y bloquea el grupo (`select ... for update`), para que dos altas simultáneas no pasen de 50 miembros.
- **Límite de 5 grupos:** `create_group` y `join_group` cuentan las pertenencias del jugador dentro de la transacción y bloquean primero su fila de `profiles`. Si no existe, la crean con `username = null`, y así serializan las altas del mismo jugador.

### 5. Ranking del grupo

`get_group_ranking` llama a `private.leaderboard` con estos participantes: los miembros del grupo, con `nickname` como nombre visible, `nickname_key` como clave de orden y `member_id` como id de fila. Todo lo demás es idéntico al global: periodos, solo partidas terminadas, `rank()`, 100 filas y `me`. Si `private.leaderboard` del primer cambio no admite otro conjunto de participantes, la tarea 2.1 lo generaliza manteniendo verde `leaderboard_test.sql`.

### 6. Respuestas de los miembros

- `get_member_answers(p_group_id, p_member_id)` no recibe ningún día: usa siempre `public.current_challenge_date()`.
- **Comprobaciones, en orden:**
  1. el que llama es miembro;
  2. `p_member_id` es de ese grupo;
  3. el que llama tiene la partida de hoy con `completed_at is not null`; si no, responde `locked` sin más datos;
  4. el miembro tiene la partida de hoy terminada; si no, responde `not_played`.
- **Devuelve**, por pregunta: posición, enunciado, puntos de la pregunta y las respuestas (`label`, `tier`, `points`) en el orden en que las dio, como `get_day_results` pero sin porcentajes ni Reliquia, que el jugador ya conoce por su propio revelado.
- **"Hoy" en el margen de 09:00 a 09:15:** `current_challenge_date()` ya es el día nuevo. Las respuestas del día anterior dejan de verse a las 09:00 en punto, como pide la spec.
- Se usa el mismo cálculo que `get_day_results` (extraído a una función privada si hace falta), para que el revelado y la vista del grupo no diverjan.

### 7. Cliente

- **Rutas:**
  - `/grupos` (`GroupsPage`);
  - `/grupos/:groupId` (`GroupPage`);
  - `/grupos/unirse/:code` (`JoinGroupPage`).
  - Enlace "Grupos" en el pie, después de "Ranking".
- **`GroupsPage`:** lista de grupos, "Crear grupo" (formulario con "Nombre del grupo" y "Tu nombre en el grupo") y "Unirse a un grupo" (campo de código con formato `ABC-DEF` mientras se escribe). "Continuar" navega a `/grupos/unirse/<código>`.
- **`JoinGroupPage`:**
  - sin identidad, muestra la invitación y "Continuar", que crea la identidad con la misma función que usa "Jugar";
  - con identidad, llama a `find_group` y, según el `status`, lleva al grupo (`member`), pide el nombre (`ok`) o muestra el error.
- **`GroupPage`:**
  - título con el nombre del grupo en su tarjeta;
  - código y "Invitar" (compartir nativo o copiar, como `ShareButton`, con "Enlace copiado");
  - ranking con el componente compartido;
  - "Tu nombre en el grupo";
  - "Miembros", con "Expulsar" solo para el administrador;
  - "Cambiar nombre del grupo" solo para el administrador;
  - "Salir del grupo".
  - Las confirmaciones son en dos pasos, como "Borrar mis datos". Si `get_group` responde `not_a_member`, lleva a `/grupos`.
- **Tabla compartida:** `src/components/Leaderboard.tsx` sale de `RankingPage`. Recibe las filas, la fila propia y, opcionalmente, una función para expandir una fila. En "Hoy" de un grupo, cada fila de otro miembro es un botón con `aria-expanded` que muestra debajo sus respuestas (o "Termina el reto de hoy para ver sus respuestas.").
- **Lógica pura en `src/domain/groupCode.ts`:** normalizar y formatear el código, y el alfabeto.
- `GameApi` suma una llamada por RPC. El doble `fakeGameApi` las implementa en memoria.

## Risks / Trade-offs

- [Adivinar códigos con muchas identidades anónimas] → El límite de 10 fallos por hora y cuenta, el límite de altas anónimas por IP de Supabase y el espacio de 1,5 × 10⁸ códigos lo hacen poco rentable. Lo peor que consigue un atacante es entrar en un grupo y ver nombres y puntos, nunca respuestas antes de jugar. El administrador puede expulsarle.
- [Un expulsado puede volver con otra identidad] → Se asume: la expulsión va por cuenta, y crear otra identidad pierde el historial. El administrador puede volver a expulsarle.
- [Ver las respuestas de los demás anima a compartirlas por fuera antes de que otros jueguen] → Solo las ve quien ya ha terminado, así que el servidor no filtra nada que el propio jugador no pudiera contar. El reparto por fuera no se puede evitar.
- [Dos altas simultáneas en un grupo casi lleno] → Se resuelve con el bloqueo del grupo en `join_group` (decisión 4).
- [`private.leaderboard` o la validación de nombres de `ranking-global` no quedaron reutilizables] → Las tareas 1.2 y 2.1 las generalizan sin cambiar su comportamiento, con sus tests como red de seguridad.

## Migration Plan

1. Se aplica después de la migración de `ranking-global`. Una migración nueva (`*_grupos.sql`) crea las tablas, el trigger, las funciones con sus permisos y la limpieza de `group_join_failures`. No toca datos existentes.
2. Se prueba en local con `pnpm db:test`. Luego, con la confirmación del usuario, se aplica en dev y en prod con `supabase db push`.
3. El frontend se despliega después de la migración.
4. **Vuelta atrás:** una migración que borre las funciones, el trigger y las tablas de grupos. El ranking global no se ve afectado.
