# Proposal

## Why

El repositorio es público y el juego ya está en producción, pero el repositorio todavía parece un proyecto interno. El README es un manual de operaciones (refs de Supabase, dónde están las contraseñas, cómo desplegar a prod). No hay licencia, así que no queda claro qué se puede hacer con el código. Tampoco hay forma privada de avisar de una vulnerabilidad. Y las protecciones gratuitas de GitHub para repos públicos están todas desactivadas: el escaneo de secretos, su protección al hacer push y las alertas y PRs de seguridad de Dependabot. Esto último incumple la spec `platform-security`, que exige actualizaciones automáticas de seguridad.

Además, en el historial público hay contenido antiguo del juego: los días del 2026-11-28 al 2026-12-27, borrados en `0e4e63d`. Los días futuros se reescribieron y no coincide ninguna pregunta, pero nada impide reutilizar por error una de esas preguntas, cuyas respuestas y rarezas cualquiera puede leer.

## What Changes

- **README de portada**, como el de un juego público, en español (el público del juego es hispanohablante):
  - nombre y lema, captura y enlace "Jugar";
  - qué es y cómo se juega;
  - características;
  - stack;
  - cómo arrancarlo en local, en corto;
  - cómo avisar de un fallo (email) o de una vulnerabilidad (`SECURITY.md`);
  - licencia y créditos.
- **`docs/DESARROLLO.md`** con todo lo de desarrollo y operaciones que hoy está en el README, sin perder nada.
- **`LICENSE`**: "Todos los derechos reservados". El código se puede ver, pero no copiar, modificar ni distribuir sin permiso. Lo de terceros (fuentes, fotos de los hechos y dependencias) conserva su licencia. No se aceptan pull requests externos.
- **`SECURITY.md`**: cómo avisar en privado de una vulnerabilidad (aviso privado de GitHub o email), qué entra en el alcance y qué no hacer (no probar contra producción con datos de otros, no publicar el fallo antes de que se corrija).
- **Ajustes del repositorio en GitHub:**
  - mantener los issues activados (decisión del usuario al aplicar el cambio: el equipo los usa como lista de tareas; GitHub no permite limitarlos a los colaboradores);
  - activar el escaneo de secretos y su protección al hacer push;
  - activar las alertas y los PRs de seguridad de Dependabot;
  - activar el aviso privado de vulnerabilidades;
  - añadir temas;
  - activar "borrar la rama al fusionar" y borrar las ramas remotas ya fusionadas.
- **Preguntas del historial vetadas.** `pnpm content:check` falla si un día usa una pregunta que ya se publicó en el historial del repositorio público. Se compara con una lista de huellas (hashes), sin volver a publicar el texto.
- **Repaso de la configuración de producción** que no está en el código:
  - en Supabase prod, el hook de altas solo anónimas, el límite de altas anónimas por IP y la URL del sitio;
  - en Vercel, que los previews piden inicio de sesión.
  - Se corrige lo que no esté como dice la documentación.
- **Versión 1.0.0** en `package.json`: el juego ya está publicado.

**Fuera de alcance:**
- Reescribir el historial de git para borrar el contenido antiguo. Ya es público, y reescribirlo rompería los clones sin recuperar nada.
- Traducir el README al inglés.
- Plantillas de issues y de PR (los issues son del equipo y no se aceptan PR externos).
- Captcha en las altas anónimas (se valora tras el repaso de la configuración).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `platform-security`:
  - el repositorio público tiene activados el escaneo de secretos, la protección al hacer push, las alertas y los PRs de seguridad de Dependabot y el aviso privado de vulnerabilidades;
  - existe una política de seguridad que explica cómo avisar;
  - el contenido no puede reutilizar preguntas publicadas en el historial;
  - los previews del despliegue piden inicio de sesión.

## Impact

- **Documentación:** `README.md`, `docs/DESARROLLO.md` (nuevo), `LICENSE` (nuevo), `SECURITY.md` (nuevo), `PRODUCT.md` y `.claude/skills` si citan secciones del README que se mueven.
- **Scripts:** `scripts/content/check.ts` y `scripts/content/push.ts` (comprobación de preguntas vetadas), con un fichero de huellas y su generador.
- **`package.json`:** versión.
- **GitHub (externo, con confirmación del usuario):** ajustes del repositorio y borrado de las ramas remotas fusionadas.
- **Supabase prod y Vercel (externo, con confirmación del usuario):** solo si el repaso encuentra algo que corregir.
- Sin cambios en la app ni en la base de datos.
