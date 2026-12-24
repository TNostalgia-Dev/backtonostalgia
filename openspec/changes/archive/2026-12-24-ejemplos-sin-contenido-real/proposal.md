# Proposal

## Why

El contenido del juego vive en el repositorio privado, pero los specs, los tests y los documentos de OpenSpec del repositorio público citan preguntas reales como ejemplo, a veces con sus respuestas y su rareza. Al cruzarlos el 2026-12-13, seis días aún no jugados (del 2026-12-15 al 2026-12-26) tienen la pregunta o alguna respuesta citada en el repositorio público, en algún caso con la Reliquia o con buena parte de la lista. El juego nunca enseña la lista completa de respuestas, así que es información que un jugador no puede conseguir de otra forma. Nada impide que vuelva a pasar con cada cambio nuevo.

## What Changes

- **Norma:** los ejemplos de specs, tests y artefactos de OpenSpec usan preguntas y respuestas inventadas, nunca las del repositorio de contenido.
- **Comprobación en `pnpm content:check` y `pnpm content:push`:** falla si el enunciado de una pregunta de un día aún no jugado, o una de sus respuestas "Vintage" o Reliquia, aparece en algún fichero versionado del repositorio público. Quedan fuera `openspec/changes/archive/`, que es historial ya publicado, y los ficheros binarios. El mensaje dice qué día, qué texto y en qué fichero, sin repetir más contenido del necesario.
- **Ejemplos sustituidos:** los specs vigentes (`openspec/specs/`), los tests y los fixtures que hoy citan preguntas de días no jugados pasan a usar ejemplos inventados, para que la comprobación quede en verde.

**Fuera de alcance:**
- Cambiar el contenido de los días ya filtrados: se acepta el spoiler (decisión del usuario).
- Reescribir el historial de git o editar `openspec/changes/archive/`.
- Los días ya jugados: su contenido se puede seguir citando.
- Mover ficheros al repositorio privado: ninguno lo necesita, y lo ya publicado sigue en el historial.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `platform-security`: requisito nuevo junto al de que el contenido no se guarde en el repositorio público: tampoco puede aparecer citado en specs, tests o documentos, y la validación del contenido lo comprueba para los días aún no jugados.
- `daily-content`: los ejemplos de seis requisitos ("Patrón de tipos de cada día", "Preguntas de propiedad comprobables", "Respuestas obvias en las preguntas abiertas", "Aviso de palabras generales en preguntas de lugar", "Rareza de lo que se escribe primero" y "Enunciados originales") pasan a ser inventados. Las reglas no cambian.

## Impact

- **Scripts:** módulo nuevo `scripts/content/publicCitations.ts` (lectura de los ficheros con `git ls-files` y la comparación), con sus tests, y su llamada desde `scripts/content/check.ts` y `scripts/content/push.ts`.
- **Specs vigentes:** `openspec/specs/daily-content/spec.md`, mediante el delta de este cambio.
- **Tests:** `scripts/content/schema.test.ts`, el único que citaba días no jugados.
- **Configuración de OpenSpec:** una regla en `openspec/config.yaml` para que los artefactos nuevos usen ejemplos inventados.
- **Documentación:** `docs/DESARROLLO.md`, junto a las preguntas vetadas.
- Sin cambios en la app, la base de datos ni el repositorio de contenido.
