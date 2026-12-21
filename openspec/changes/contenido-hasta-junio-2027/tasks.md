# Tasks

Notas para todas las tareas:

- **Dónde se trabaja:** en el repositorio privado `../backtonostalgia-contenido`, salvo que la tarea diga otra cosa. En este repositorio no se escribe ningún enunciado, respuesta ni rareza (design, decisión 1).
- **Encargos:** los subagentes reciben el encargo de `generador/ENCARGO.md` (tarea 1.3).
- **Navegador:** no hay comprobaciones en el navegador. Un día futuro solo se juega cuando el reloj del servidor llega a su fecha, así que la carga se verifica con la salida de `content:push` (`updated` o `unchanged`).

## 1. Preparación

- [x] 1.1 Copiar el calendario aprobado (`cal-1.tsv` … `cal-6.tsv` del scratchpad de la sesión que lo preparó) a `generador/CALENDARIO.md`. Debe tener una tabla con la fecha, los tres temas y la fecha señalada, y una sección "Reserva" con al menos 10 temas por tipo (`categoria`, `cerrada` y `propiedad`), nuevos y sin repetir ninguno del calendario. Si el borrador ya no está en el scratchpad, reconstruirlo desde la conversación en la que se aprobó. Verificar que tiene 182 filas, del 2026-12-28 al 2027-06-27.
- [x] 1.2 Copiar `checkcal.ts` a `generador/checkcal.ts` y hacer que lea `CALENDARIO.md`, la reserva incluida, con la ruta del repositorio del juego en `BN_APP_DIR`. Debe comprobar:
  - fechas consecutivas;
  - ningún enunciado duplicado;
  - ningún enunciado vetado (por su huella, en `retired-prompts.json`), ya jugado en `days/` o publicado en el historial.

  Verificar que da 0 errores y que, al meter a propósito "Frutas" o un tema duplicado, los detecta.
- [x] 1.3 Escribir `generador/ENCARGO.md` con dos encargos:
  - **Generador**, design decisión 2: qué leer, fuentes descargadas, obvias antes de las respuestas, `check-day.sh` y `sonda.js` limpios, y dudas en el informe;
  - **Revisor**, design decisión 4: la lista de comprobaciones tema a tema, qué corrige y qué devuelve como duda.

  Los dos llevan el criterio único de rareza de la decisión 3 y la regla de sustitución de la decisión 6. Verificar que el fichero contiene las cinco rarezas con su criterio y los rangos de propiedad del README.
- [x] 1.4 Hacer el commit en el repositorio privado ("Calendario hasta el 2027-06-27, encargos y comprobación"), sin línea de coautor. Verificar que `git status` queda limpio.

## 2. Tanda 1a: del 2026-12-28 al 2026-12-31 (plazo: 28 de diciembre a las 09:00)

- [x] 2.1 Lanzar 2 subagentes generadores en paralelo (28–29 y 30–31). Al recibir sus informes, verificar en cada día que `bash generador/check-day.sh <día>` da ✓ y ningún ✗, y que `node generador/sonda.js <día>` termina con código 0. Si un par no cumple, relanzarlo.
- [x] 2.2 Lanzar un subagente revisor distinto para los 4 días. Verificar en su informe:
  - las cerradas cuadran con la fuente vuelta a descargar;
  - las correcciones aplicadas dejan `check-day.sh` y `sonda.js` limpios;
  - las dudas quedan listadas.
- [x] 2.3 Añadir a `generador/DECISIONES.md` las dudas y sustituciones de la tanda y hacer los dos commits (generación y revisión). Ejecutar `pnpm content:check` desde el repositorio del juego y verificar que no da errores.
- [x] 2.4 Ejecutar `pnpm content:push --env dev --from 2026-12-28` y verificar que salen `updated` los días 28 a 31 y `unchanged` los anteriores.
- [ ] 2.5 Enseñar al usuario un resumen de la tanda:
  - enunciados;
  - recuento por rareza de cada tema;
  - Reliquias;
  - dudas.

  Con su visto bueno explícito, ejecutar `pnpm content:push --env prod --confirm-prod --from 2026-12-28` antes de las 09:00 del 28 de diciembre y verificar que los cuatro días salen `updated`.

## 3. Tanda 1b: del 2027-01-01 al 2027-01-31

- [ ] 3.1 Lanzar 16 subagentes generadores (15 pares y el día 31 solo), varios a la vez. Verificar `check-day.sh` y `sonda.js` limpios en los 31 días.
- [ ] 3.2 Lanzar un subagente revisor distinto para la tanda (o dos, por quincenas, si el contexto no da para toda). Verificar sus informes como en la tarea 2.2.
- [ ] 3.3 `DECISIONES.md`, los commits y `pnpm content:check` sin errores, como en la tarea 2.3.
- [ ] 3.4 `pnpm content:push --env dev --from 2027-01-01`. Verificar que los 31 días salen `updated` y los anteriores `unchanged`.
- [ ] 3.5 Resumen al usuario como en la tarea 2.5 y, con su visto bueno, `--env prod --confirm-prod --from 2027-01-01`. Verificar que salen `updated`.

## 4. Tanda 2: febrero de 2027

- [ ] 4.1 Antes de generar, comprobar las fechas señaladas de la tanda (Carnaval, San Valentín, Super Bowl, Goya, Año Nuevo chino) y aplicar la decisión 6 si alguna no se cumple. Verificar con `checkcal.ts` si cambia algún tema.
- [ ] 4.2 Lanzar 14 subagentes generadores. Verificar `check-day.sh` y `sonda.js` limpios en los 28 días.
- [ ] 4.3 Revisión independiente, verificada como en la tarea 2.2.
- [ ] 4.4 `DECISIONES.md`, los commits y `pnpm content:check` sin errores.
- [ ] 4.5 `pnpm content:push --env dev --from 2027-02-01`. Verificar `updated` y `unchanged`.
- [ ] 4.6 Resumen al usuario y, con su visto bueno, la carga en prod. Verificar `updated`.

## 5. Tanda 3: marzo de 2027

- [ ] 5.1 Comprobar las fechas señaladas (Óscar, Fallas, Semana Santa y Pascua, Día del Teatro) y si las cerradas de temporada ya tienen fuente estable. Aplicar la decisión 6 si hace falta y verificar con `checkcal.ts`.
- [ ] 5.2 Lanzar 16 subagentes generadores. Verificar `check-day.sh` y `sonda.js` limpios en los 31 días.
- [ ] 5.3 Revisión independiente, verificada como en la tarea 2.2.
- [ ] 5.4 `DECISIONES.md`, los commits y `pnpm content:check` sin errores.
- [ ] 5.5 `pnpm content:push --env dev --from 2027-03-01`. Verificar `updated` y `unchanged`.
- [ ] 5.6 Resumen al usuario y, con su visto bueno, la carga en prod. Verificar `updated`.

## 6. Tanda 4: abril de 2027

- [ ] 6.1 Comprobar las fechas señaladas (Feria de Abril, Día de la Tierra, Sant Jordi) y aplicar la decisión 6 si hace falta. Verificar con `checkcal.ts`.
- [ ] 6.2 Lanzar 15 subagentes generadores. Verificar `check-day.sh` y `sonda.js` limpios en los 30 días.
- [ ] 6.3 Revisión independiente, verificada como en la tarea 2.2.
- [ ] 6.4 `DECISIONES.md`, los commits y `pnpm content:check` sin errores.
- [ ] 6.5 `pnpm content:push --env dev --from 2027-04-01`. Verificar `updated` y `unchanged`.
- [ ] 6.6 Resumen al usuario y, con su visto bueno, la carga en prod. Verificar `updated`.

## 7. Tanda 5: mayo de 2027

- [ ] 7.1 Comprobar las fechas señaladas (Día de la Madre, Día de Star Wars, final de Eurovisión, Día del Orgullo Friki, final de la Champions) y las cerradas de la temporada 2026-2027 (Champions, Euroliga, estadios). Aplicar la decisión 6 si hace falta y verificar con `checkcal.ts`.
- [ ] 7.2 Lanzar 16 subagentes generadores. Verificar `check-day.sh` y `sonda.js` limpios en los 31 días.
- [ ] 7.3 Revisión independiente, verificada como en la tarea 2.2.
- [ ] 7.4 `DECISIONES.md`, los commits y `pnpm content:check` sin errores.
- [ ] 7.5 `pnpm content:push --env dev --from 2027-05-01`. Verificar `updated` y `unchanged`.
- [ ] 7.6 Resumen al usuario y, con su visto bueno, la carga en prod. Verificar `updated`.

## 8. Tanda 6: del 2027-06-01 al 2027-06-27

- [ ] 8.1 Comprobar las fechas señaladas (Roland Garros, finales de la NBA, verano, San Juan) y las cerradas de temporada (Serie A, Segunda División y el calendario de Fórmula 1 de 2027). Aplicar la decisión 6 si hace falta y verificar con `checkcal.ts`.
- [ ] 8.2 Lanzar 14 subagentes generadores. Verificar `check-day.sh` y `sonda.js` limpios en los 27 días.
- [ ] 8.3 Revisión independiente, verificada como en la tarea 2.2.
- [ ] 8.4 `DECISIONES.md`, los commits y `pnpm content:check` sin errores.
- [ ] 8.5 `pnpm content:push --env dev --from 2027-06-01`. Verificar `updated` y `unchanged`.
- [ ] 8.6 Resumen al usuario y, con su visto bueno, la carga en prod. Verificar `updated`.

## 9. Revisión global

- [ ] 9.1 Ejecutar `pnpm content:check --todos` y `node generador/sonda.js` en los 182 días. Verificar que no hay errores y que se ha resuelto cada aviso pendiente, o que está anotado en `DECISIONES.md` por qué se mantiene.
- [ ] 9.2 Escribir un script temporal, fuera del repositorio, que saque por tema el número de respuestas de cada rareza y marque las que se salen de los rangos de la decisión 3. Revisar cada tema marcado. Verificar que, después de los ajustes, ningún tema queda fuera de rango sin una razón anotada.
- [ ] 9.3 Leer las listas de "Lo de siempre" y "De ayer" y la Reliquia de los 546 temas para comprobar que la escala es coherente entre días, y buscar solapes entre días cercanos. Corregir lo que haga falta, regenerar, y verificar `check-day.sh` y `sonda.js` limpios en cada día tocado.
- [ ] 9.4 Si la revisión global cambia días ya cargados que no se han jugado, volver a cargarlos en dev con `--from` y, con el visto bueno del usuario, en prod. Verificar que solo salen `updated` los días tocados. Hacer el commit de la revisión en el repositorio privado.

## Workflow follow-up

- Archivar el cambio con `/opsx:archive` cuando la última tanda esté en prod y la revisión global, cerrada.
