# Tasks

Va antes que `avisos-por-pareja-de-respuestas`, que parte del umbral de este cambio.

## 1. Regla en el servidor

- [ ] 1.1 Crear `supabase/migrations/AAAAMMDDHHMMSS_sugerencias_mas_precisas.sql`, que redefine `public.suggest_answer` con la regla mixta (design, decisión 1). Copiar el cuerpo de `20261207011500_alias_a_la_primera.sql` y cambiar solo la condición de distancia: `levenshtein <= case when v_length <= 7 then 1 else 2 end` y `(v_length >= 7 or left(f.form, 1) = left(v_normalized, 1))`. Repetir `revoke`/`grant`. Verificar con 1.2.
- [ ] 1.2 Actualizar `supabase/tests/suggest_answer_test.sql` y su `plan()`. Verificar que `pnpm db:start && pnpm db:test` pasa entero.
  - Cambiar la descripción de 'telefnoo' a "con 8 o más caracteres admite distancia 2".
  - Añadir, con respuestas de prueba nuevas en el día del test si hace falta:
    - 'tienda' con "Agenda" en la lista da `null`;
    - 'tesoro' con "Teatro" da `null`;
    - 'telfno' (6 caracteres, distancia 2) con "Teléfono" da `null`;
    - 'rscalera' con "Escalera" da 'Escalera';
    - 'xartera' (7 caracteres, primera letra distinta) da 'Cartera'.
  - Comprobar que siguen pasando 'carteta', 'mobil', 'mocil', 'telefomo', 'llaves', 'mech', 'pañu', 'carte' y 'cartero', y en `answer_aliases_test.sql`, 'billetra' y 'billet'.

## 2. Validador

- [ ] 2.1 En `scripts/content/similarity.ts`, que `nearDistance` dé 1 hasta 7 caracteres y 2 desde 8, y que `nearPairs` descarte los pares cuya forma más corta tenga menos de 7 caracteres y empiecen por letra distinta (design, decisión 2). Actualizar los comentarios que citan el umbral antiguo, también en `scripts/content/schema.ts`. Verificar con 2.2.
- [ ] 2.2 Actualizar `scripts/content/similarity.test.ts` y `schema.test.ts`. Verificar que `pnpm test` pasa:
  - el test de fuerza bruta compara con la regla nueva;
  - casos de la spec: "Pato"/"Plato" avisa; "Gato"/"Pato" no; "Carnero"/"Cordero" no; "Lavadora"/"Lavadero" sí; "Moto" (alias de "Motocicleta")/"Mono" sí.
- [ ] 2.3 Ejecutar `pnpm content:check` antes y después del cambio y anotar en el PR el número de avisos de formas casi iguales. Verificar que todos los días siguen válidos y que el número baja (se esperan unas 1710 parejas de respuestas frente a 3375).
- [ ] 2.4 Actualizar en `README.md` la descripción del aviso de formas casi iguales (sección `content:check`) y, si se cita, el umbral de la sugerencia en `PRODUCT.md`. Verificar que `pnpm format:check` pasa.

## 3. Repositorio de contenido

- [ ] 3.1 En `backtonostalgia-contenido`:
  - cambiar `classify` de `generador/sonda.js` a la regla mixta;
  - añadir `generador/eval-sugerencias.js`, que mide las erratas sintéticas y las sugerencias absurdas conocidas sobre los días desde una fecha (design, tabla de la decisión 1).

  Verificar que `node generador/eval-sugerencias.js 2026-12-08` da para la regla mixta unas cifras cercanas a 84,8 %, 99,4 % y 1 absurda. Verificar también que `node generador/sonda.js AAAA-MM-DD` da OK en todas las entradas de `obvias` de cada día aún no jugado. Commit sin Co-Authored-By.

## 4. Despliegue y comprobación

- [ ] 4.1 Aplicar la migración a dev: `supabase migration list` contra dev y `db push --remote` desde el árbol cuyo historial coincida. Verificar que `migration list` muestra la migración en dev.
- [ ] 4.2 Comprobar en el navegador contra dev, como jugador anónimo, en la pregunta `propiedad` del día en curso. Antes, elegir con `generador/eval-sugerencias.js` o con la sonda:
  - un texto que con la regla antigua sugería una forma con otra primera letra;
  - una errata desde la segunda letra de una respuesta.

  Pasos:
  - enviar el primer texto → se ve "No está en la lista" y no hay botón "¿Querías decir …?";
  - enviar la errata → el campo contiene la forma principal y se ve "¿Querías decir <forma>?";
  - sin errores en la consola.
- [ ] 4.3 Con el visto bueno del usuario, aplicar la migración a prod (`migration list` antes y después). Verificar que `migration list` la muestra en prod.

## 5. Entrega

- [ ] 5.1 Verificar que `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check` y `pnpm build` pasan. Commit sin Co-Authored-By, push y PR contra `main`. Verificar que la CI pasa en verde. El usuario fusiona.
