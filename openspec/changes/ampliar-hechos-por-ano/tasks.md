# Tasks

## 1. Validación y herramientas

- [x] 1.1 Cambiar en `scripts/facts/schema.ts` el aviso de pocos hechos: que salte por debajo de 10 hechos por año (constante `MIN_FACTS`) en lugar del objetivo de 20, y actualizar `schema.test.ts` con los escenarios "Año por debajo del mínimo editorial" y "Año con el mínimo editorial"; verificar con `pnpm vitest run scripts/facts`
- [x] 1.2 Añadir `content:facts:verify` (`scripts/facts/verify.ts` y su lógica testeable): enlaces de Wikipedia comprobados por lotes con la API de MediaWiki (falla si no existen o si son de desambiguación, avisa si son redirecciones), otros enlaces con `GET` 2xx, y la hoja de miniaturas `.cache/verify/AAAA.png` con id y texto rotulados y celda "Ilustración"; tests con un fetcher falso para los tres escenarios de "Comprobación de enlaces e imágenes"; verificar con `pnpm vitest run scripts/facts` y ejecutándolo sobre 1992 (la hoja se genera y se ve)
- [x] 1.3 Añadir `content:facts:approve --year --ids` (`scripts/facts/approve.ts`): valida el fichero, comprueba los enlaces de esos hechos y, si todo va bien, los aprueba con `applyAction`; si algo falla, no aprueba ninguno. Tests del escenario "Aprobación del agente" y del enlace roto; verificar con `pnpm vitest run scripts/facts`
- [x] 1.4 Registrar los dos comandos en `package.json` y documentarlos junto a los demás `content:facts:*` en `docs/DESARROLLO.md`; verificar que `pnpm lint`, `pnpm typecheck` (o el script equivalente) y `pnpm test` pasan
- [x] 1.5 Añadir `content:facts:candidates --query` (busca en Commons, se queda con las imágenes de licencia válida y genera una hoja de candidatas numeradas) y `content:facts:set-image` (pone en un hecho el fichero de Commons elegido, con licencia, autor y URLs leídos de Commons, o la ilustración), y no guardar en caché las respuestas de error de la API; tests con fetcher falso; verificar con `pnpm vitest run scripts/facts` y buscando candidatas reales para el AVE de 1992

## 2. Criterios de revisión

- [x] 2.1 Escribir `years/CRITERIOS.md` en `backtonostalgia-contenido` con los criterios de design.md (decisión 2) y la regla de "Imagen correspondiente al hecho", con ejemplos buenos y malos sacados de los hechos actuales (1992-02, 1823-01, 1969-01, 1992-01), y enlazarlo desde el README del contenido; verificar que el fichero existe y que el README lo enlaza

## 3. Piloto: 1990–1999

- [x] 3.1 Repasar los hechos actuales de 1990–1999 con `CRITERIOS.md` (texto, fecha, enlace, imagen), corregir los que fallen y completar cada año hasta 10 hechos o más; verificar con `pnpm content:facts:check` (sin errores, sin avisos de palabras de riesgo, y 1990–1999 fuera del aviso de pocos hechos y del de prioridad hispana)
- [x] 3.2 Pasar `pnpm content:facts:verify --from 1990 --to 1999` sin errores, mirar las 10 hojas de miniaturas y cambiar cada imagen que no corresponda; verificar volviendo a generar las hojas y mirándolas
- [x] 3.3 Aprobar los hechos de la década con `content:facts:approve` y cargar en dev con `pnpm content:facts:push --env dev --from 1990 --to 1999`; verificar que la carga no deja pendientes ni dice "se retiran"
- [x] 3.4 Comprobación en el navegador (skill verificar-en-navegador): abrir /creditos, elegir la década de 1990 → se ven los créditos de los hechos nuevos (por ejemplo, el texto de un hecho añadido en 3.1) con su autor, licencia y enlace de origen
- [x] 3.5 Commit de la década en `backtonostalgia-contenido` y ajuste de `CRITERIOS.md` con lo aprendido en el piloto; verificar con `git log` del contenido

## 4. Tandas de 1950 a 2026

Cada tarea: autor (subagente) con `CRITERIOS.md` → `content:facts:verify` y hojas mirados → revisión cruzada de otro subagente → correcciones → `content:facts:approve` → `content:facts:check` sin errores ni avisos de pocos hechos en la década → `content:facts:push --env dev` sin pendientes ni retiradas → commit en el contenido.

- [x] 4.1 1950–1959
- [x] 4.2 1960–1969
- [x] 4.3 1970–1979
- [x] 4.4 1980–1989
- [x] 4.5 2000–2009
- [x] 4.6 2010–2019
- [x] 4.7 2020–2026

## 5. Tandas de 1900 a 1949

Igual que en el grupo 4.

- [x] 5.1 1900–1909
- [x] 5.2 1910–1919
- [x] 5.3 1920–1929
- [x] 5.4 1930–1939
- [x] 5.5 1940–1949

## 6. Tandas de 1800 a 1899

Igual que en el grupo 4. Los años que no lleguen a 4 hechos hispanos con fuente fiable se apuntan para el resumen final (design.md, decisión 6).

- [ ] 6.1 1800–1809
- [ ] 6.2 1810–1819
- [x] 6.3 1820–1829
- [x] 6.4 1830–1839
- [x] 6.5 1840–1849
- [x] 6.6 1850–1859
- [x] 6.7 1860–1869
- [x] 6.8 1870–1879
- [x] 6.9 1880–1889
- [x] 6.10 1890–1899

## 7. Pasada final y producción

- [ ] 7.1 Pasada final de 1800 a 2026: `pnpm content:facts:check --complete` sin errores y sin el aviso de pocos hechos; `pnpm content:facts:verify` sin errores; mirar de nuevo las hojas de miniaturas de todos los años y corregir lo que falle (aprobando de nuevo lo corregido). Incluye lo visto en la revisión cruzada de las décadas: la misma imagen en varios hechos (49 grupos, sobre todo retratos repetidos como Cela, Carlos Fuentes o García Márquez; preferir un retrato de la época de cada hecho), protagonistas repetidos demasiadas veces en años cercanos (Bad Bunny en cinco hechos de 2018 a 2026, Karol G con la misma foto en 2019 y 2023) y actos institucionales o religiosos como 2013-03 (elección del papa), igual que se quitaron las bodas reales
- [ ] 7.2 Carga completa en dev (`pnpm content:facts:push --env dev`) sin pendientes ni retiradas, y comprobación en el navegador: abrir /creditos, recorrer las décadas de 1800, 1900 y 2020 → cada una muestra créditos
- [ ] 7.3 Carga en producción (`pnpm content:facts:push --env prod --confirm-prod`) sin pendientes ni retiradas; verificar con el resumen de la carga (2.270 hechos o más, 227 años) y abriendo /creditos en la web de producción → la década de 1990 muestra los créditos nuevos
- [ ] 7.4 Resumen final para el usuario: hechos por año, reparto por ámbito y categoría, imágenes cambiadas de los hechos que ya existían, hechos descartados y años con aviso hispano aceptado

## Workflow follow-up

- Archivar el cambio cuando el usuario lo dé por bueno.
