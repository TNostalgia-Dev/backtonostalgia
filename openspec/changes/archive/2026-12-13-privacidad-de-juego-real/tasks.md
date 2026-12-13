# Tasks

## 1. Datos reales del responsable

- [x] 1.1 `src/content/privacy.ts`: responsable "Back to Nostalgia", email tnosltalgia.dev@gmail.com y sin el comentario de datos de ejemplo (design.md, decisión 1). Quitar el comentario "MVP" de `src/pages/PrivacyPage.tsx`. Verificación: en `src/pages/PrivacyPage.test.tsx`, el test de `privacyHasPlaceholders()` pasa a exigir `false` y los casos de marcadores siguen dando `true`.

## 2. Comprobaciones previas al texto

- [x] 2.1 Leer los DPA y las páginas de privacidad vigentes de Supabase y Vercel y anotar en design.md (decisión 3) qué garantía declara cada uno para las transferencias fuera de la UE, con el enlace y la fecha de consulta. Verificación: design.md tiene una tabla con proveedor, garantía, fuente y fecha.
- [x] 2.2 Comprobar qué guarda la app en el navegador: abrir la app de desarrollo (`pnpm dev`) con playwright-cli como jugador anónimo, pulsar "Jugar" y listar las claves de `localStorage`, las cookies y las cachés. Verificación: anotar en design.md (Context) la lista; debe ser la sesión de Supabase, las claves `bn:` y la caché del service worker, sin cookies. Si aparece algo más, explicarlo en el apartado de cookies.

## 3. Política reescrita

- [x] 3.1 Reescribir `src/pages/PrivacyPage.tsx` con la introducción y los once apartados en el orden de la spec (decisión 2):
  - "Quiénes somos" con el email como enlace `mailto:`;
  - "Con quién compartimos tus datos" en lugar de "Encargados del tratamiento";
  - "Transferencias fuera de la Unión Europea" con lo anotado en 2.1;
  - "Cookies y almacenamiento en tu navegador" con lo anotado en 2.2;
  - "Cómo protegemos tus datos" según la decisión 4;
  - "Cambios en esta política".
  - Se conservan las frases que piden las specs sobre el nombre del ranking (con el texto de `ranking-solo-con-nombre`), los grupos, el código de cuenta, los plazos y el borrado.
  - Verificación: tests de `src/pages/PrivacyPage.test.tsx`:
    - los once títulos de nivel 2, en orden;
    - el enlace `mailto:tnosltalgia.dev@gmail.com` en "Quiénes somos" y en "Tus derechos";
    - el texto no contiene "ejemplo", "example.com" ni corchetes;
    - un caso por cada escenario nuevo de la spec (transferencias, cookies, seguridad, cambios);
    - los casos que ya había, adaptados al título "Con quién compartimos tus datos".
- [x] 3.2 Actualizar `PRIVACY_UPDATED` a la fecha prevista de publicación (decisión 5). Verificación: el test de la fecha muestra "Última actualización: <fecha>.".
- [x] 3.3 Comprobar en el navegador contra la app de desarrollo (`pnpm dev`):
  - abrir `/` y pulsar "Privacidad" en el pie: la ruta es `/privacidad`, se ve "Quiénes somos" con el enlace "tnosltalgia.dev@gmail.com";
  - en un viewport de móvil (390 × 844), la página se lee sin desbordarse en horizontal y el enlace se puede pulsar.
  - Verificación: capturas de escritorio y de móvil, sin errores en la consola.

## 4. Documentación

- [x] 4.1 `PRODUCT.md`: quitar de "Evidence on Hand" la línea de los datos de ejemplo de la política. Verificación: `grep -n "ejemplo" PRODUCT.md` no habla de la política.

## 5. Integración

- [x] 5.1 Comprobaciones finales. Verificación: `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test:coverage` (cobertura ≥ 80 %) y `pnpm build` en verde, y `pnpm test:e2e` sigue en verde con `e2e/privacy.spec.ts`.

## Workflow follow-up

- Implementar después de archivar `ranking-solo-con-nombre`, para partir de su texto de la política.
- Archivar el cambio con `/opsx:archive` cuando el PR esté fusionado.
