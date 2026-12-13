# Tasks

## 1. Documentación pública

- [x] 1.1 Mover el contenido del README actual a `docs/DESARROLLO.md` tal cual, corrigiendo sus enlaces internos y relativos (design.md, decisión 1). Verificación: todas las secciones del README antiguo están en `DESARROLLO.md` (comparar la lista de títulos con `grep "^#" `) y los enlaces relativos apuntan a ficheros que existen.
- [x] 1.2 Captura de la portada de producción en móvil (390 × 844) con playwright-cli, sin pulsar "Jugar", guardada en `docs/img/portada-movil.webp`. Verificación: el fichero existe, muestra el letrero y el botón "Jugar", y no se ha creado ninguna sesión (no hay clave `sb-` en `localStorage` al terminar).
- [x] 1.3 README de portada según la decisión 1: nombre y lema, captura, enlace a https://backtonostalgia.vercel.app, cómo se juega, características, stack, arrancarlo en local con enlace a `docs/DESARROLLO.md`, fallos y seguridad (email y `SECURITY.md`, sin issues), licencia y créditos. Sin imágenes de servicios externos. Verificación: `pnpm format:check` en verde y todos los enlaces relativos del README apuntan a ficheros que existen.
- [x] 1.4 `LICENSE` según la decisión 2 y `SECURITY.md` según la decisión 3. Verificación: los dos ficheros existen en la raíz; `SECURITY.md` incluye el email tnosltalgia.dev@gmail.com y pide no publicar el fallo antes de corregirlo ni probar con datos de otros jugadores.
- [x] 1.5 `package.json` en la versión `1.0.0` (decisión 7) y `PRODUCT.md` revisado por si cita secciones movidas del README. Verificación: `pnpm build` en verde.

## 2. Preguntas vetadas

- [x] 2.1 `scripts/content/retired-prompts.ts`: recorre todas las versiones de `content/days/*.json` del historial y escribe `scripts/content/retired-prompts.json` con las huellas SHA-256 de cada pregunta normalizada, ordenadas y sin repetir (decisión 4). Ejecutarlo y commitear el resultado. Verificación: test de Vitest de la función de huella (mayúsculas, tildes y espacios dan la misma huella; la ñ no se confunde con la n) y el JSON solo contiene cadenas hexadecimales de 64 caracteres.
- [x] 2.2 En `scripts/content/load.ts`, error "pregunta ya publicada en el historial" para los días posteriores al día de juego en curso cuya pregunta esté en la lista, con el día y la pregunta en el mensaje. Lo usan `content:check` y `content:push`. Verificación: tests de `scripts/content/load.test.ts`:
  - un día futuro con una pregunta vetada da error;
  - con otras mayúsculas o tildes, también;
  - un día ya jugado con esa pregunta no da error;
  - un día futuro sin preguntas vetadas pasa.
- [x] 2.3 Ejecutar `pnpm content:check` contra el repositorio privado de contenido. Verificación: no hay errores de preguntas vetadas (los días futuros ya se reescribieron). Si hay alguno, avisar al usuario antes de seguir.
- [x] 2.4 Documentar en `docs/DESARROLLO.md` la regla de las preguntas vetadas y cómo regenerar la lista. Verificación: la sección existe y el comando documentado se ejecuta tal como está escrito.

## 3. Ajustes de GitHub

- [x] 3.1 Con el visto bueno del usuario, aplicar con `gh api` los ajustes de la decisión 5: borrar rama al fusionar (los issues se mantienen activados, por decisión del usuario), escaneo de secretos con protección al hacer push, alertas y actualizaciones de seguridad de Dependabot, aviso privado de vulnerabilidades y temas. Si falta algún permiso del token, pedir al usuario `! gh auth refresh -h github.com -s admin:repo_hook`. Verificación: cada comprobación de la tabla de la decisión 5 da el valor esperado. Anotar la salida en el PR.
- [x] 3.2 Con el visto bueno del usuario, borrar las ramas remotas fusionadas en `main`, salvo `main` y las que tengan un PR abierto (#37 de Dependabot). Verificación: `git ls-remote --heads origin` solo lista `main` y las ramas con PR abierto.

## 4. Repaso de Supabase y Vercel

- [x] 4.1 Leer la configuración de Auth de dev y prod con la Management API (decisión 6) y comprobar el hook `before_user_created`, las altas anónimas con límite por IP y la URL del sitio. Verificación: tabla en design.md (decisión 6) con el valor de cada campo en dev y prod. Lo que no coincida se corrige con el visto bueno del usuario; lo que no se pueda leer se apunta como pendiente.
- [x] 4.2 Comprobar con `curl` que el último preview responde 401 o con el inicio de sesión de Vercel, y que producción responde 200 con todas las cabeceras de seguridad de la spec `platform-security`. Verificación: códigos de estado y cabeceras anotados en design.md (decisión 6).

## 5. Integración

- [x] 5.1 Comprobaciones finales. Verificación: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test:coverage` (cobertura ≥ 80 %) y `pnpm build` en verde.

## Workflow follow-up

- Archivar el cambio con `/opsx:archive` cuando el PR esté fusionado.
