# Proposal

## Why

El contenido del juego se acaba el 27 de diciembre de 2026: a partir del día 28 no hay reto. Queremos tener seis meses de margen, hasta el 27 de junio de 2027, para no depender de generar contenido a última hora y para poder revisarlo con calma antes de que se juegue.

## What Changes

- **Contenido nuevo del 2026-12-28 al 2027-06-27:** 182 días y 546 temas, en el repositorio privado `backtonostalgia-contenido`. Cada día sigue el patrón actual: `categoria`, `cerrada` y `propiedad`, con sus listas completas, alias, obvias, rareza y una Reliquia por tema.
- **Calendario de temas aprobado por el usuario:** fija el tema de cada día y tiene en cuenta las fechas señaladas (Nochevieja, Reyes, Carnaval, San Valentín, Semana Santa, Sant Jordi, Eurovisión, San Juan…). Se guarda solo en el repositorio privado, porque los enunciados de días que aún no se han jugado no pueden aparecer en este repositorio público.
- **Generación por tandas mensuales:** cada par de días lo genera un subagente con el generador existente (`writeDay`, `check-day.sh`, `sonda.js`).
- **Revisión independiente de cada tanda:** la hace un subagente distinto del que generó los días. Comprueba la completitud y la fuente de las cerradas, la rareza de cada respuesta, la Reliquia, las obvias, los alias y que no haya nada inapropiado.
- **Revisión global al final:** solapes entre días, avisos de `content:check --todos` y un repaso de las rarezas de todos los días.
- **Prioridad por plazo:** la primera tanda (del 28 de diciembre al 31 de enero) se genera, se revisa y se carga primero, porque el día 28 tiene que estar en prod antes de las 09:00.
- Sin cambios en el código del juego, en la base de datos ni en las reglas del contenido.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. Las reglas de `daily-content` y `rarity-scoring` se aplican tal como están. Este cambio solo produce contenido, así que declara `skip_specs: true`.

## Impact

- **Repositorio privado `backtonostalgia-contenido`:**
  - `generador/CALENDARIO.md` con el calendario aprobado;
  - `generador/2026-12-28.js` a `generador/2027-06-27.js` y sus `days/*.json`;
  - las dudas y decisiones nuevas, en `generador/DECISIONES.md`.
- **Este repositorio:** solo los artefactos de este cambio, sin ningún enunciado ni respuesta. `pnpm content:check` y `pnpm content:push` se usan tal como están.
- **Supabase:**
  - `content:push --env dev` por tandas;
  - `--env prod --confirm-prod` solo con el visto bueno del usuario en cada carga.
- **Coste:** muchas ejecuciones de subagentes (unas 90 de generación y 6 de revisión, más las que haya que repetir). El usuario lo ha autorizado.
- **Riesgos:**
  - fechas de eventos de 2027 aún sin confirmar;
  - preguntas de propiedad que no lleguen a 300 respuestas;
  - cerradas cuya fuente cambie (temporadas deportivas, listas de Wikipedia).

  El diseño explica cómo se trata cada uno.
