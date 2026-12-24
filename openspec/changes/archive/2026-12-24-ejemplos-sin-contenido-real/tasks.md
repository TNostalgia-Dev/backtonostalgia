# Tasks

## 1. Detección de citas

- [x] 1.1 Crear `scripts/content/publicCitations.ts` con una función pura que recibe los días válidos, el día de juego en curso y una lista de `{ path, text }`, y devuelve las citas como `ContentIssue` según la decisión 1 del diseño: enunciados de dos o más palabras, y respuestas "Retro", "Vintage" o Reliquia en un fichero que contiene su enunciado. Debe normalizar con `src/domain/normalize.ts`, comparar palabras completas (con ñ) e ignorar los días anteriores al día en curso. Los tests usan solo los ejemplos inventados del spec. Verificación: `scripts/content/publicCitations.test.ts` cubre los escenarios del delta de `platform-security` que no dependen de git (enunciado en un test, día ya jugado, respuesta rara junto a su pregunta, enunciado de una palabra sin respuestas raras, palabra dentro de otra) y pasa con `pnpm test`.
- [x] 1.2 Añadir la lectura de los ficheros con `git ls-files --cached --others --exclude-standard` desde la raíz del repositorio, excluyendo `openspec/changes/archive/` y los binarios (byte nulo en los primeros 8 KB). Si `git` falla, error claro (design.md, decisión 2). Verificación: un test con un repositorio git temporal (`git init` en un directorio de `tmpdir`) comprueba que se leen los ficheros commiteados y los nuevos sin commitear, y no los ignorados, ni los de `archive/`, ni los binarios.

## 2. Integración en los comandos

- [x] 2.1 Llamar a la comprobación desde `scripts/content/check.ts` y `scripts/content/push.ts` y sumar las citas a los errores, con el formato de `formatIssue`. En `push.ts`, antes de cargar ningún día. Verificación: con un directorio de contenido temporal (`--dir`) que tiene, para mañana, la pregunta "Cosas que hay en un hotel", y un fichero de prueba sin commitear que la cita, `pnpm content:check --dir <tmp>` falla e indica el día, el texto y el fichero; `pnpm content:push --env local --dir <tmp>` falla igual sin cargar nada (solo `--env local`, nunca dev ni prod). Borrar el fichero de prueba al terminar.
- [x] 2.2 Documentar la comprobación en `docs/DESARROLLO.md`, junto a las preguntas vetadas: qué cuenta como cita, qué ficheros se revisan (también los nuevos sin commitear) y cómo se corrige. Verificación: `pnpm format:check` en verde.

## 3. Ejemplos inventados

- [x] 3.1 Ejecutar `pnpm content:check` con el repositorio privado real y sustituir cada cita que señale fuera de `openspec/specs/` por un ejemplo inventado. En `scripts/content/schema.test.ts`, usar los del spec ("Cosas que hay en un observatorio", "Cosas que hay en un hotel" con "Huéspedes" y el alias "Gente", "Cosas que tienen enchufe"), también en los mensajes esperados. Cada ejemplo nuevo se comprueba contra el repositorio privado antes de escribirlo. Verificación: `pnpm test` en verde y `pnpm content:check` solo señala citas en `openspec/specs/daily-content/spec.md`, que se resuelven al archivar (tarea 3.3).
- [x] 3.2 Añadir a `openspec/config.yaml` una regla, para todos los artefactos, de que los ejemplos de preguntas y respuestas son inventados y nunca salen del repositorio de contenido, y de que al describir una fuga se nombran ficheros y requisitos, no el contenido. Verificación: `openspec instructions proposal --change ejemplos-sin-contenido-real --json` muestra la regla, y `openspec validate ejemplos-sin-contenido-real --strict` sigue en verde.
- [x] 3.3 Mientras el cambio no se archive, `openspec/specs/daily-content/spec.md` conserva los ejemplos antiguos y `content:check` los señala. Si hay que cargar contenido antes de archivar, aplicar ya el delta con `openspec sync` (o `/opsx:sync`). Verificación: tras el sync, o tras el archivado, `pnpm content:check` en verde con el repositorio privado real.

## 4. Verificación final

- [x] 4.1 `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm format:check` en verde, y `pnpm content:check` en verde con el repositorio privado real (tras la tarea 3.3). Verificación: salida de los cinco comandos.

## Workflow follow-up

- Archivar el cambio cuando esté fusionado; el archivado aplica los deltas de `platform-security` y `daily-content` a `openspec/specs/`.
