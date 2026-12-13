# Design

## Context

- **Ranking global.** `public.get_ranking(p_period)` (migración `20261212100000_ranking_global.sql`) junta los jugadores con nombre de `public.profiles` y llama a `private.leaderboard`, que devuelve `{ period, from, to, total, has_name, rows, me }`. Hoy devuelve las filas a cualquier sesión, tenga nombre o no: `has_name` solo sirve para que la pantalla enseñe la invitación.
- **Pantalla.** `src/pages/RankingPage.tsx` pinta siempre `<Leaderboard>` (pestañas, skeleton, filas, total) y, si la respuesta trae `has_name: false`, añade la tarjeta `NameInvite`. El componente y el hook `useLeaderboard` se comparten con el ranking de los grupos, que no cambia.
- **Reglas del nombre.** `public.set_username` valida con `private.check_display_name`, que ya rechaza los reservados comparándolos con `private.display_name_reserved_key` (sin mayúsculas, tildes, espacios, `_`, `.` ni `-`). El cliente traduce el estado `reserved` a "Ese nombre no está disponible. Elige otro."
- **Operaciones de administración.** No hay panel. Las cargas de contenido se lanzan desde la máquina de un desarrollador con la clave secreta (`scripts/content/credentials.ts`), llamando a funciones de `public` concedidas solo a `service_role` (`content_upsert_day`), y exigen `--confirm-prod` en producción.

## Goals / Non-Goals

**Goals:**
- El corte del ranking sin nombre lo decide el servidor; la pantalla solo lo refleja.
- La pantalla sin nombre no deja ver las pestañas ni un instante, tampoco mientras carga.
- Retirar un nombre es un comando de una línea, sin tocar la base de datos a mano.

**Non-Goals:**
- Cambiar `private.leaderboard` ni el ranking de los grupos.
- Guardar quién bloqueó un nombre o por qué: no hay más de un administrador ni auditoría que lo pida.

## Decisions

### 1. `get_ranking` corta la respuesta sin nombre, con la misma forma

Si quien llama no tiene nombre, `get_ranking` no calcula la clasificación y devuelve:

```json
{ "period": "day", "from": "…", "to": "…", "total": 0, "has_name": false, "rows": [], "me": null }
```

- Mantiene la forma de `Ranking` (`src/game/types.ts`), así el tipo y el doble de test no cambian. `total: 0` es un relleno: la pantalla no lo muestra sin nombre.
- Además ahorra el cálculo del histórico para quien no lo va a ver.
- **Alternativa descartada:** lanzar un error `name_required`. Obligaría a tratarlo como fallo en `useLeaderboard` (que hoy enseña "Reintentar") y a distinguirlo del resto de errores, sin ganar nada.
- **Alternativa descartada:** cortar solo en la pantalla. `get_ranking` seguiría devolviendo filas a cualquier sesión anónima con la clave pública.

### 2. La pantalla decide con la primera respuesta

`RankingPage` deja de pintar `<Leaderboard>` hasta saber si el jugador tiene nombre:

```
carga "Hoy" ──> skeleton de filas, SIN pestañas
        │
        ├─ has_name: false ──> solo la tarjeta "Ponte un nombre para ver el ranking."
        └─ has_name: true  ──> <Leaderboard> como hasta ahora
```

- Se usa la respuesta de "Hoy" que ya se pedía: no hace falta llamar antes a `get_my_profile`.
- Si la primera carga falla, se muestra el error con "Reintentar", sin pestañas.
- Ponerse o quitarse el nombre ocurre en `/cuenta`; al volver, `/ranking` se monta de nuevo y vuelve a preguntar, así que no hace falta invalidar nada.
- El texto cambia de "Ponte un nombre para aparecer en el ranking." a "Ponte un nombre para ver el ranking.".

### 3. Nombres bloqueados en una tabla privada

```sql
create table private.blocked_usernames (
  name_key text primary key,        -- private.display_name_reserved_key(nombre)
  name text not null,               -- el nombre tal como se bloqueó, para leerlo a mano
  blocked_at timestamptz not null default now()
);
```

- En el esquema `private`: la API de datos no lo expone y nadie, salvo las funciones `security definer`, puede leerlo.
- Sin `user_id`: no cuelga de ninguna cuenta, así que borrar la cuenta no lo desbloquea y no guarda datos del jugador (spec `privacy-compliance`).
- La clave es la misma que la de los reservados, así que "Insulto99", "Ínsulto.99" e "insulto_99" son el mismo nombre bloqueado.
- **Alternativa descartada:** añadirlos al array de `private.reserved_usernames()`. Haría falta una migración por cada nombre.

### 4. `set_username` consulta los bloqueados

Tras `private.check_display_name` y antes de guardar, `set_username` devuelve `{ status: 'reserved' }` si la clave del nombre está en `private.blocked_usernames`.

- Se reutiliza el estado `reserved` y su mensaje: al jugador no le importa si el nombre es reservado o está bloqueado, y no conviene decirle "este nombre se ha bloqueado por ofensivo".
- `check_display_name` sigue siendo `immutable` y sin leer tablas: lo usan también los grupos, que quedan fuera de este cambio.

### 5. `public.admin_block_username(p_username text)` solo para `service_role`

```
admin_block_username('Insulto99')
  1. valida el texto con check_display_name (sin reservados); si no es válido, { status: 'invalid' }
  2. inserta la clave en private.blocked_usernames (si ya estaba, no hace nada)
  3. pone username = null en los perfiles cuya clave coincide
  4. devuelve { status: 'ok', name, cleared: <perfiles a los que quitó el nombre> }
```

- En `public` para poder llamarla por RPC con la clave secreta, como `content_upsert_day`. `revoke … from public, anon, authenticated` y `grant … to service_role`.
- El paso 3 compara con la clave de los reservados, no con `username_key`: también quita el nombre a quien tenga una variante ("Insulto.99"), que es lo que se busca.
- No cambia `username_changed_at`: el jugador puede elegir otro nombre al momento.
- Idempotente: lanzarla dos veces deja lo mismo y la segunda devuelve `cleared: 0`.

### 6. Comando `pnpm admin:block-name`

`scripts/admin/block-name.ts`, con la misma estructura que `scripts/content/push.ts`:

```
pnpm admin:block-name --env local|dev|prod [--confirm-prod] "<nombre>"
```

- Credenciales con `credentials(env)` de `scripts/content/credentials.ts`.
- En `prod` sin `--confirm-prod`, termina con error antes de conectar.
- Imprime el nombre bloqueado y a cuántos jugadores se lo ha quitado.
- La lógica que se puede probar (parseo de argumentos y mensaje del resultado) va en una función pura con su test de Vitest.

## Risks / Trade-offs

- [Un jugador ofensivo prueba otro nombre ofensivo] → Se retira también; cada retirada es un comando. Si se repite mucho, el siguiente paso sería un filtro de palabras al elegir nombre (fuera de alcance).
- [Bloquear por variante quita el nombre a un tercero con un nombre parecido] → Solo coincide si es el mismo nombre quitando mayúsculas, tildes, espacios, `_`, `.` y `-`; en la práctica es la misma persona o una imitación.
- [Los grupos siguen sin moderación] → Solo los ven sus miembros y el administrador puede expulsar.
- [Quien juega sin nombre pierde un incentivo para mirar el ranking] → Es lo que se busca: la tarjeta le explica cómo entrar.

## Migration Plan

1. Migración nueva con los cambios de `get_ranking`, `set_username`, la tabla y la función de administración. `db push` primero en dev y, con el visto bueno del usuario, en prod.
2. `pnpm db:types` para que `admin_block_username` aparezca en `src/api/database.types.ts`.
3. Despliegue del frontend. El orden con la migración da igual:
   - frontend nuevo con la base antigua: la pantalla ve `has_name: false` y enseña solo la tarjeta, aunque lleguen filas;
   - frontend antiguo con la base nueva: un jugador sin nombre ve "Aún no hay nadie en el ranking de hoy." y la invitación antigua hasta que recargue.
4. Marcha atrás: una migración que restaure la versión anterior de `get_ranking` y `set_username`. La tabla de bloqueados puede quedarse.
