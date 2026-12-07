# Design

## Context

- **Validador:** `reviewWarnings` (`scripts/content/schema.ts`) recorre, por cada pregunta, las parejas de formas casi iguales que da `nearPairs`, descarta las de la misma respuesta y las parejas singular/plural, y emite un `ContentIssue` por pareja de formas. `validateContent` devuelve todos los avisos de todos los días.
- **Salida:** `printWarnings` (`scripts/content/load.ts`) los imprime uno por línea, y la llaman `check.ts` y `push.ts`.
- **Día de juego:** el día en curso es `(hora de Madrid − 9 h)::date`, como en `private.challenge_date` (`20261127230000_challenge_date.sql`).
- **Cifras de hoy**, con el umbral antiguo: 5085 avisos, de ellos 5037 de formas casi iguales, que son 3375 parejas de respuestas; 517 son de días anteriores al 8 de diciembre. Con el umbral de `sugerencias-mas-precisas` quedan unas 1710 parejas.

## Goals / Non-Goals

**Goals:**

- Que el número de avisos sea el de cosas que revisar: una por pareja de respuestas y solo de días que aún se pueden cambiar.

**Non-Goals:**

- Cambiar qué se considera casi igual: es el cambio `sugerencias-mas-precisas`.
- Silenciar parejas ya revisadas (una lista de excepciones en el contenido). Es posible más adelante si, aun agrupados, siguen siendo demasiados.

## Decisions

### 1. Agrupar en `reviewWarnings`, por pareja de índices de respuesta

Por cada pregunta, se acumulan en un `Map` con clave `min(a, b)-max(a, b)` (índices de respuesta) las parejas de formas que hoy generan aviso. Al final se emite un aviso por clave:

- **forma citada:** la pareja de menor distancia y, a igualdad, la primera en orden de aparición;
- **mensaje:** el actual, más ", y N parejas de formas más" cuando N > 0;
- **ruta:** la de la forma citada, como ahora.

**Alternativa descartada:** agrupar al imprimir, en `printWarnings`. `validateContent` seguiría devolviendo miles de avisos y los tests del validador no verían el agrupamiento.

### 2. Filtrar por fecha al imprimir, no al validar

`validateContent` sigue devolviendo los avisos de todos los días, cada uno con su `file`. `printWarnings(warnings, { since })` muestra solo los de días con fecha posterior a `since`, con un resumen por día delante: `2026-12-09: 12 avisos`. Al final, una línea dice cuántos avisos de días anteriores no se muestran. `check.ts` y `push.ts` calculan `since` como el día de juego en curso, salvo con `--todos`.

- **Cálculo del día de juego:** con `Intl.DateTimeFormat` en `Europe/Madrid` sobre `Date.now() − 9 h`, en una función pequeña con tests de las dos franjas (antes y después de las 09:00) y del cambio de hora.
- **Errores:** `issues` no se filtra nunca.

**Alternativa descartada:** filtrar en `validateContent`. Los tests del validador dependerían del reloj, y `content:push` necesita validar todos los días igualmente.

### 3. Opción `--todos`

Mismo nombre en `content:check` y `content:push`, con `parseArgs`. Sin la opción, el comportamiento nuevo es el predeterminado: así lo usa `check-day.sh` del repositorio de contenido sin cambios. Ese script valida un día que aún no se ha jugado, que es posterior al día en curso.

## Risks / Trade-offs

- **Un aviso agrupado esconde formas.** → El mensaje dice cuántas parejas más hay, y la regla es determinista: corregir la pareja citada y volver a validar muestra la siguiente.
- **Al revisar un día de hoy no salen sus avisos** (el día ya está en juego). → Correcto: ese día ya no se puede cambiar si alguien lo ha jugado. Para verlos, `--todos`.
- **Reloj de la máquina mal puesto.** → El filtro solo afecta a lo que se muestra; los errores se comprueban siempre en todo.
