# Design

## Context

- `src/content/privacy.ts` guarda el responsable (`PRIVACY_CONTROLLER`), la fecha (`PRIVACY_UPDATED`) y `privacyHasPlaceholders`, que detecta datos de ejemplo. Hoy un test comprueba que los datos *son* de ejemplo (`toBe(true)`).
- `src/pages/PrivacyPage.tsx` pinta siete apartados con el componente local `Section` dentro de un `CrtFrame`. El email sale como texto en negrita, no como enlace.
- `src/pages/PrivacyPage.test.tsx` comprueba los títulos de los apartados y frases concretas. `e2e/privacy.spec.ts` solo mira las peticiones de red.
- El cambio `ranking-solo-con-nombre` toca dos frases de "Qué datos tratamos" (quién ve el nombre y los nombres bloqueados). Este cambio parte de ese texto.
- En el navegador se guardan: la sesión de Supabase (`localStorage`, clave `sb-<ref>-auth-token`), los ajustes con prefijo `bn:` (`src/lib/localData.ts`) y la caché del service worker de la PWA con los ficheros de la app. No hay cookies propias.
- Comprobado el 13 de diciembre de 2026 con playwright-cli, como jugador anónimo que pulsa "Jugar" y cambia el sonido: en `pnpm dev` solo aparece `sb-smoujflatfseziqygvex-auth-token` (en desarrollo no se registra el service worker). En la build (`vite preview`) aparecen:
  - `localStorage`: `sb-<ref>-auth-token` (la sesión) y `bn:audio` (los ajustes de sonido);
  - Cache Storage: `workbox-precache-v2-…`, con 34 ficheros de la propia app (HTML, JS, CSS, iconos, manifiesto), todos del mismo dominio;
  - un service worker (`/sw.js`);
  - sin cookies, sin `sessionStorage` y sin IndexedDB.

## Goals / Non-Goals

**Goals:**
- Que la política se lea como la de un juego publicado: título claro, introducción, apartados que el jugador espera y el tono del juego.
- Que no pueda volver a publicarse con datos de ejemplo sin que falle un test.
- No prometer nada que el sistema no haga: cada afirmación nueva (transferencias, seguridad, almacenamiento) se comprueba antes de escribirla.

**Non-Goals:**
- Cambiar el componente visual de la página: siguen el `CrtFrame` y `Section`.
- Extraer el texto a Markdown o a un CMS.

## Decisions

### 1. Datos del responsable en `privacy.ts`

```ts
export const PRIVACY_CONTROLLER = {
  name: 'Back to Nostalgia',
  contactEmail: 'tnosltalgia.dev@gmail.com',
} as const;
```

- `privacyHasPlaceholders` se queda como guardia y su test pasa a exigir `false` con los datos reales. Si alguien vuelve a poner un marcador, el test falla.
- Se quita el comentario "DE MOMENTO SON DATOS DE EJEMPLO" de `privacy.ts` y el de "MVP" de `PrivacyPage.tsx`.
- El email sale como `<a href="mailto:…">`, que se puede pulsar en el móvil.

### 2. Apartados: de los siete actuales a once

```
Ahora                          Nuevo                                   Contenido
---------------------------    ------------------------------------    ---------------------------------
(sin introducción)             introducción (sin título)               qué es la política, en 2 frases
Responsable                    Quiénes somos                           Back to Nostalgia + email
Qué datos tratamos             Qué datos tratamos                      igual, en lenguaje más llano
Para qué los usamos            Para qué los usamos                     igual
Base legal                     Base legal                              igual
Cuánto tiempo los guardamos    Cuánto tiempo los guardamos             igual (lo exige la spec)
Encargados del tratamiento     Con quién compartimos tus datos         Supabase y Vercel, qué hace cada uno
-                              Transferencias fuera de la UE           nuevo (decisión 3)
(línea en "Qué datos")         Cookies y almacenamiento en tu          nuevo: sesión, sonido, ficheros de
                               navegador                               la app; sin banner y por qué
-                              Cómo protegemos tus datos               nuevo (decisión 4)
Tus derechos                   Tus derechos                            igual + enlace al email
-                              Cambios en esta política                nuevo
```

- La fecha "Última actualización" sigue arriba del todo.
- Se mantienen los títulos que citan las specs ("Qué datos tratamos", "Cuánto tiempo los guardamos", "Tus derechos"). "Encargados del tratamiento" se renombra porque es jerga: el jugador entiende mejor "Con quién compartimos tus datos". El término legal sigue en el texto ("encargados del tratamiento").
- Tono: tuteo y frases cortas, como el resto del juego (`PRODUCT.md`, "Brand Commitments"), pero sin chistes: es un texto legal.

### 3. Transferencias: comprobar antes de escribir

Supabase y Vercel son empresas de fuera de la Unión Europea. Los datos de juego están en Fráncfort, pero el soporte, la red de Vercel o los registros técnicos pueden implicar acceso desde fuera de la UE.

- Antes de redactar el apartado, se leen los acuerdos de tratamiento de datos (DPA) y las páginas de privacidad vigentes de los dos proveedores, para ver qué garantía declaran: el Marco de Privacidad de Datos UE-EE. UU., cláusulas contractuales tipo o ambas.
- El texto dice solo lo que esas fuentes digan, y las fuentes con su fecha de consulta quedan anotadas en este design.md.
Fuentes consultadas el 13 de diciembre de 2026:

| Proveedor | Quién firma | Garantía para transferencias fuera del EEE | Fuente |
|---|---|---|---|
| Supabase | Supabase Pte. Ltd. (Singapur) | Cláusulas contractuales tipo de la Decisión (UE) 2021/914, módulos 2 y 3, con ley irlandesa (DPA, apartado 12 y anexo 2). Su política de privacidad cita transferencias a Estados Unidos y Singapur con esas cláusulas. No menciona el Marco de Privacidad de Datos UE-EE. UU. | https://supabase.com/legal/dpa (sin fecha; «Version» sin fecha) y https://supabase.com/privacy |
| Vercel | Vercel Inc. (Estados Unidos) | Cláusulas contractuales tipo de la Decisión 2021/914, módulos 1, 2 y 3, con ley irlandesa (DPA, anexo 3). Su aviso de privacidad declara además la adhesión al Marco de Privacidad de Datos UE-EE. UU. | https://vercel.com/legal/dpa (actualizado el 17-03-2026, vigente desde el 31-03-2026) y https://vercel.com/legal/privacy-notice (1-06-2026) |

- La garantía común a los dos son las cláusulas contractuales tipo, que forman parte del contrato que nos aplica a nosotros como cliente. El texto cita esas cláusulas y, para Vercel, también el Marco de Privacidad, que declara en su propio aviso. No se ha podido leer la lista pública del Marco (la página carga la lista con JavaScript).
- **Corrección a la spec:** Supabase no contrata como empresa de Estados Unidos sino de Singapur. El texto dice "empresas de fuera de la Unión Europea" y nombra Estados Unidos como el país principal desde el que se accede; el requisito "Transferencias internacionales en la política" se ajusta a eso.
- **Alternativa descartada:** escribir una garantía genérica ("con las garantías previstas en el RGPD"), que es lo que pone hoy. Un jugador o la AEPD pueden preguntar cuál.

### 4. Seguridad: solo lo que ya garantizan las specs

El apartado se apoya en requisitos existentes de `platform-security` y `player-account`, no en promesas nuevas:
- conexiones HTTPS;
- sin acceso directo a las tablas, solo por las funciones del juego;
- el código de cuenta guardado como resumen;
- grupos visibles solo para sus miembros;
- borrado automático por inactividad.

No se nombran herramientas internas (RLS, pgTAP) ni se promete "seguridad total".

### 5. Fecha de actualización

`PRIVACY_UPDATED` toma la fecha en que el cambio se publica en producción. Si `ranking-solo-con-nombre` ya la cambió, se vuelve a actualizar.

## Risks / Trade-offs

- [El email publicado en la web recibirá spam] → Es el precio de un contacto real, que el RGPD exige. Gmail filtra la mayor parte.
- [Sin revisión legal profesional] → El contenido no cambia lo que ya estaba (datos, plazos, base legal); solo se reorganiza y se completa con hechos comprobados. Se recomienda una revisión profesional si el juego crece o se monetiza.
- [El responsable es una marca, no una persona ni una empresa] → Decisión del usuario. Con un email atendido, el riesgo práctico es bajo. Habría que revisarlo si hay ingresos.
- [Un proveedor cambia de garantía] → La fecha de consulta queda en design.md; cualquier cambio de proveedor obliga a revisar este apartado.
