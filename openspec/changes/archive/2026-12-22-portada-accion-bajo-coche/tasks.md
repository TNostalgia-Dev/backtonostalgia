# Tasks

## 1. Caja del coche en crucero

- [x] 1.1 En `src/layout/car.ts`, extraer la `y` de carretera en reposo de `carPose` a una función compartida y añadir `cruiseBox(w, h)` → `{ top, bottom }` (design.md, decisión 1). `carPose` debe dar las mismas poses que antes. Tests en `car.test.ts`:
  - para 390 × 844, `top` y `bottom` rodean el 80,2 % del alto y `bottom − top` es `carWidth(390) · 0,68`;
  - el centro de `cruiseBox` coincide con la `y` de `carPose` en crucero con `time` sin traqueteo;
  - los tests de `carPose` que ya existen siguen pasando.
- [x] 1.2 En `resize()` de `src/layout/DeLorean.tsx`, escribir `--car-top` y `--car-bottom` en px en `document.documentElement` solo si `h > 0`, y quitarlas al desmontar (design.md, decisión 1). Tests en `DeLorean.test.tsx`:
  - con el canvas de 400 × 800 de los tests, las dos variables valen lo que da `cruiseBox(400, 800)`, con y sin movimiento reducido;
  - al cambiar el tamaño y lanzar `resize`, se actualizan;
  - al desmontar, desaparecen.

## 2. Portada en dos huecos

- [x] 2.1 En `src/pages/HomePage.tsx`, separar el contenido de la primera pantalla en `sky` y `ground` (design.md, decisiones 2–4):
  - **cielo:** alto `calc(var(--car-top,77svh) - var(--header-h,0px) - 1.25rem)` como `min-h`, con el contenido centrado;
  - **suelo:** `margin-top: calc(var(--car-bottom,83svh) - var(--car-top,77svh) + 20px)`, con el botón arriba y "Cómo se juega" con `mt-auto`;
  - **en el cielo:** el lema en todos los estados salvo `done`, `unavailable` y error; `NextChallenge` con el reto completado (en `text-2xl sm:text-3xl`); el aviso de día sin reto; el mensaje de `LoadError`;
  - **en el suelo:** "Jugar", "Seguir jugando", "Ver tus resultados", "Reintentar" o el skeleton; nada sin reto hoy.

  Tests en `HomePage.test.tsx`, actualizando los que ya hay:
  - con el reto completado, no aparece el lema, aparece el `timer`, y el `timer` va antes que "Ver tus resultados" en el orden del documento;
  - sin empezar, a medias y cargando, aparece el lema;
  - sin reto hoy, el aviso aparece y no hay ningún enlace "Jugar";
  - con error, el mensaje va antes que "Reintentar";
  - el resto de tests de la portada (cuenta atrás, nueva consulta a la hora, sin consultas en bucle) siguen pasando.

  Comprobar con `pnpm test` y `pnpm lint`.
- [x] 2.2 Actualizar `DESIGN.md`:
  - en Layout, la portada con cielo y suelo alrededor del coche y las variables `--car-top` y `--car-bottom`;
  - en Movimiento del escenario, nada.

  Verificar que el texto describe lo implementado: lema o cuenta atrás arriba, botón 20 px bajo el coche y "Cómo se juega" bajo el pliegue en pantallas bajas.

## 3. Comprobación en el navegador

- [x] 3.1 Con la skill verificar-en-navegador, abrir `http://localhost:5173/` como jugador anónimo nuevo en 390 × 844, 375 × 667 y 1440 × 900. En cada tamaño:
  - se ve el lema "3 temas · 1 minuto por tema";
  - el enlace "Jugar" existe y su `getBoundingClientRect().top` es mayor o igual que `--car-bottom` + 20 px, leído con `eval`;
  - el `bottom` del lema es menor que `--car-top`;
  - a 375 × 667, "Cómo se juega" no se solapa con "Jugar".

  Guardar las tres capturas en el scratchpad y mirarlas.
- [x] 3.2 En 390 × 844, jugar el reto completo como jugador anónimo, sin respuestas o con alguna, hasta `/resultados`, y volver a `/`. Comprobar:
  - se ve "El próximo reto empieza en" con un `timer` encima del coche (su `bottom` es menor que `--car-top`);
  - no se ve el lema;
  - "Ver tus resultados" empieza a la misma altura que "Jugar" en 3.1 (±1 px).

  Guardar captura. Los estados "sin reto hoy" y "la cuenta atrás llega a 0" dependen de la hora del servidor y quedan cubiertos por los tests de `HomePage.test.tsx` de 2.1.
