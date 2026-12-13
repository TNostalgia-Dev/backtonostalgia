# Proposal

## Why

El juego ya está en producción y la política de privacidad sigue mostrando un responsable de ejemplo ("Back to Nostalgia (responsable de ejemplo)") y un email de `example.com`. Eso incumple el deber de informar quién trata los datos y cómo contactar (RGPD, art. 13) y da la imagen de un juego a medio hacer. Además, la política se lee como una lista técnica: le faltan las secciones que el jugador espera encontrar en la de cualquier juego publicado.

## What Changes

- **Responsable y contacto reales.** Responsable: "Back to Nostalgia". Contacto: tnosltalgia.dev@gmail.com, como enlace para escribir. Desaparecen todos los datos y comentarios "de ejemplo" y "MVP".
- **Política reescrita con la estructura de un juego publicado**, en el mismo tono cercano del juego (tuteo, frases cortas) y sin cambiar lo que se trata:
  - introducción breve;
  - quiénes somos y cómo contactar;
  - qué datos tratamos;
  - para qué los usamos;
  - base legal;
  - cuánto tiempo los guardamos;
  - con quién los compartimos (Supabase y Vercel);
  - transferencias fuera de la Unión Europea;
  - cookies y almacenamiento en tu navegador;
  - cómo protegemos tus datos;
  - tus derechos y cómo ejercerlos;
  - cambios en esta política.
- **Sin sección de menores**, por decisión del usuario.
- **Guardia contra datos de ejemplo.** Un test falla si el responsable o el email vuelven a ser de ejemplo o marcadores.
- `PRODUCT.md` deja de decir que la política usa datos de ejemplo.

**Fuera de alcance:**
- Cambiar qué datos se tratan, los plazos o los encargados: solo cambia cómo se explican.
- Aviso legal o condiciones de uso (página aparte).
- Política en otros idiomas.
- Revisión por un profesional del derecho: se recomienda, pero no forma parte del cambio.

**Dependencia:** va después de `ranking-solo-con-nombre`, que cambia quién ve el nombre del ranking y añade los nombres bloqueados. La política nueva parte de ese texto.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `privacy-compliance`:
  - la política identifica al responsable con datos reales y un email de contacto que se puede pulsar, y nunca con datos de ejemplo;
  - la política tiene las secciones nuevas (transferencias, almacenamiento en el navegador, seguridad y cambios);
  - el apartado "Encargados del tratamiento" pasa a llamarse "Con quién compartimos tus datos".

## Impact

- **Frontend:**
  - `src/content/privacy.ts`: responsable, email y fecha de actualización;
  - `src/pages/PrivacyPage.tsx`: texto y secciones;
  - `src/pages/PrivacyPage.test.tsx`: apartados, textos y guardia de datos de ejemplo.
- **E2E:** sin cambios previstos. `e2e/privacy.spec.ts` comprueba las peticiones de red, no el texto.
- **Documentación:** `PRODUCT.md` ("Evidence on Hand").
- Sin cambios en la base de datos.
