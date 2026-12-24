# Design

## Context

- `content:check` y `content:push` se ejecutan en la máquina de un desarrollador, desde la raíz del repositorio público, con el repositorio privado al lado (`load.ts`, `resolveContentDir`). Nunca en el CI, que no tiene acceso al contenido.
- `loadContent` devuelve `issues` (errores que impiden la carga), `warnings` y `days` (días válidos con su fecha y sus preguntas). `gameDayAt` da el día de juego en curso a la hora de Madrid.
- `repositorio-publico` añadió las preguntas vetadas (`scripts/content/retired.ts`): `loadContent` recibe `{ today, retired }` y suma a `issues` los días posteriores a `today` que reutilizan una pregunta del historial, con `path` como `questions[N].prompt`. Es la comprobación hermana de esta: aquella mira el historial, esta mira los ficheros actuales.
- `src/domain/normalize.ts` es la normalización del juego: sin mayúsculas, tildes ni diéresis, conservando la ñ y reduciendo los espacios.
- La revisión del 2026-12-13 encontró citas de días no jugados en `openspec/specs/daily-content/spec.md`, `scripts/content/schema.test.ts` y varios cambios archivados. El resto de coincidencias (los tests E2E, `src/test/fakeGameApi.ts`, `ResultsPage.test.tsx`, `answer-input`) son de días ya jugados.

## Goals / Non-Goals

**Goals:**
- Que citar contenido no jugado en el repositorio público sea un error que aparece solo, al validar o al cargar.
- Pocos falsos positivos: una palabra corriente no debe bloquear la carga.

**Non-Goals:**
- Comprobarlo en el CI. Haría falta dar al CI acceso al repositorio privado, y el riesgo que se busca evitar aparece al escribir specs y tests, no al desplegar.
- Detectar paráfrasis o respuestas citadas sin su pregunta.

## Decisions

### 1. Qué cuenta como cita

```
para cada día con fecha >= gameDayAt(ahora):
  para cada pregunta:
    E = normalizar(enunciado)
    para cada fichero de texto versionado (fuera de openspec/changes/archive/):
      T = normalizar(contenido)
      si E tiene 2+ palabras y E está en T como palabras completas  -> cita (enunciado)
      si E está en T:
        para cada respuesta retro / vintage / reliquia:
          si normalizar(respuesta) está en T como palabras completas  -> cita (respuesta)
```

- **Enunciados de una palabra** ("Marsupiales") solo cuentan junto a una respuesta rara. Solos son palabras corrientes (aparecen en `DESIGN.md`, en textos de la app…) y saber que existe la categoría apenas revela nada.
- **Solo las respuestas "Retro", "Vintage" y la Reliquia**, y solo en el mismo fichero que su enunciado: las obvias no dan ventaja y suelen ser palabras corrientes que aparecen en todas partes.
- **Desde el día en curso, incluido:** el día que se está jugando también se protege. Los anteriores no, porque el juego ya los ha revelado en parte y citarlos en tests es inofensivo.
- **Sin alias:** comparar también los alias multiplicaría los falsos positivos y la mayoría son formas comunes.
- **Alternativa descartada:** buscar cada respuesta rara en todo el repositorio. Muchas respuestas raras son palabras corrientes y fallaría sin motivo.

### 2. De dónde salen los ficheros

- `git ls-files --cached --others --exclude-standard` desde la raíz del repositorio público (el directorio de trabajo del script): lo versionado y lo nuevo que aún no se ha commiteado, sin lo que ignora `.gitignore`. Lo nuevo cuenta porque un cambio de OpenSpec recién escrito es justo donde más fácil es citar contenido real, y se publica en cuanto se commitea.
- Se excluyen `openspec/changes/archive/` (historial ya publicado que no se edita) y los ficheros binarios: un byte nulo en los primeros 8 KB, como hace git. `pnpm-lock.yaml` se lee como cualquier otro: no hay motivo para excluirlo.
- Si `git` no está disponible o no es un repositorio, la comprobación falla con un mensaje claro: no debe pasar en silencio.

### 3. Dónde vive

- Módulo nuevo `scripts/content/publicCitations.ts` con una función pura: recibe los días, la fecha del día en curso y una lista de `{ path, text }`, y devuelve las citas. Así se prueba sin git ni disco.
- Una función pequeña que lee los ficheros con `git ls-files` y la llamada desde `check.ts` y `push.ts`, después de `loadContent`.
- **Fuera de `loadContent`, a diferencia de las preguntas vetadas:** dentro, todos los tests de `load.test.ts` dependerían de git y del texto del repositorio, y sus días de prueba, con fecha futura, se citan a sí mismos en el propio fichero de test. Las vetadas solo leen un JSON y no tienen ese problema.
- Las citas se suman a `issues` con el formato de `formatIssue` y el mismo estilo de `path` que las vetadas: el fichero de contenido del día, `questions[N].prompt` (o `questions[N].answers`) y un mensaje como `"Cosas que hay en un hotel" aparece en scripts/content/schema.test.ts`. En `push.ts` se comprueban antes de cargar nada.
- Se reutiliza `src/domain/normalize.ts` (los scripts ya importan desde `src/domain`). Las palabras completas se comprueban sobre el texto normalizado, con límites `(^|[^a-z0-9ñ])` para no depender de `\b`, que no reconoce la ñ.

### 4. Ejemplos inventados

- Los ejemplos nuevos están en el delta de `daily-content`. Se comprobaron contra las 636 preguntas del repositorio privado (hasta el 27 de junio de 2027) y no coincide ninguno. Si en el futuro se escribe una pregunta igual, la propia comprobación lo detectará.
- Los tests de `scripts/content/schema.test.ts` que usan preguntas de días no jugados (tres, en el aviso de palabras generales) pasan a usar los mismos ejemplos que el spec ("Cosas que hay en un observatorio", "Cosas que hay en un hotel", "Cosas que tienen enchufe"). Cuáles son exactamente lo dice la propia comprobación, sin escribirlos en este cambio.
- La norma queda escrita como regla de `openspec/config.yaml` para que la reciban todos los artefactos nuevos.

## Risks / Trade-offs

- [Un falso positivo bloquea la carga de un día urgente] → El mensaje dice qué texto y en qué fichero, y se corrige cambiando el ejemplo. No hay opción para saltarse la comprobación: si hiciera falta, se añadiría en otro cambio.
- [Una cita sin su enunciado (solo una respuesta rara) no se detecta] → Aceptado: sin el enunciado no se sabe a qué pregunta pertenece. La norma de `config.yaml` cubre el resto.
- [Las citas de los días del 15 al 26 de diciembre siguen en el historial y en `archive/`] → Decisión del usuario: se acepta el spoiler.
- [Este cambio y los que vengan describen la fuga] → Sin citar el contenido: se nombran los ficheros y los requisitos, nunca las preguntas ni las respuestas reales.
- [Leer todos los ficheros versionados en cada ejecución es lento] → Son unos 550 ficheros pequeños; se leen una vez y se normalizan una vez, no por pregunta.
