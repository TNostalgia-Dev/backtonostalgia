# Tasks

## 1. Días congelados

- [x] 1.1 Consultar en dev y en prod qué fechas tienen intentos (`question_attempts` unido con `questions` por `challenge_date`) y anotar en este fichero la última fecha jugada y la fecha de ampliación resultante (el día siguiente). Verificación: la consulta y su resultado quedan anotados aquí.
  - Consulta (2026-11-28, `supabase db query --read-only`): `select q.challenge_date, count(*) from public.question_attempts qa join public.questions q on q.id = qa.question_id group by 1 order by 1`.
  - dev: solo 2026-11-28 (10 intentos). prod: solo 2026-11-28 (5 intentos).
  - Última fecha jugada: 2026-11-28 → `EXPANDED_FROM = '2026-11-29'`.

## 2. Validador de contenido

- [x] 2.1 Añadir `EXPANDED_FROM` a `scripts/content/schema.ts`: exigir 50 respuestas por pregunta en los días con fecha igual o posterior y mantener 25 en los anteriores. Verificación: tests en `schema.test.ts` con un día de 49 respuestas posterior a la fecha (falla), uno de 50 (pasa) y uno anterior con 26 (pasa).
- [x] 2.2 Detectar las parejas singular/plural según design.md (decisión 2) y reportarlas como issue con las dos etiquetas. Verificación: tests con "Moneda"/"Monedas", "Gafa de sol"/"Gafas de sol" y "Lápiz"/"Lápices" (fallan), y con "Gato"/"Pato" (no es pareja).
- [x] 2.3 Añadir `warnings` a `validateContent`: casi iguales (distancia de edición 1–2 tras normalizar, salvo parejas) y plurales en -ces. Implementar la distancia de edición sin dependencias. Verificación: tests con "Gato"/"Pato" y "Peces" que generan su aviso sin issues, y test de la distancia de edición.
- [x] 2.4 Mostrar los avisos en `content:check` y en `content:push` sin bloquear la carga. Verificación: `pnpm content:check` sobre el contenido actual pasa y lista los avisos. `pnpm test`, `pnpm lint` y el typecheck pasan.
  - Hasta terminar el grupo 3, `content:check` falla con 87 errores "necesita al menos 50 respuestas" (los 29 días ampliables). El día congelado 2026-11-28 valida y muestra su aviso ("Piña"/"Pera"). Los avisos se muestran también cuando hay errores, pero solo de los días que pasan el esquema.
- [x] 2.5 Ajustar el umbral de casi iguales al de `suggest_answer` (distancia ≤1 si la respuesta más corta tiene hasta 5 caracteres, ≤2 si tiene más), según el delta de `answer-input` y design.md (decisión 3). Con el umbral anterior salían 578 avisos, 422 de ellos entre palabras cortas distintas. Verificación: tests con "Gato"/"Pato" (avisa), "Vaca"/"Oca" (no avisa) y "Carnero"/"Cordero" (avisa); `pnpm test` y lint pasan.

## 3. Ampliación del contenido (días no jugados, en orden cronológico)

Cada tarea sigue design.md. Hay que clasificar cada pregunta como abierta (100–150 respuestas) o acotada (50–80), mantener el tier de las respuestas que ya existen, asignar el de las nuevas con el criterio de la decisión 4, reconsiderar la Reliquia y usar una sola forma singular o plural. Verificación de cada tarea: `pnpm content:check` sin errores en esos días.

- [x] 3.1 Ampliar del 2026-11-29 al 2026-12-03, salvo los días congelados en 1.1.
- [x] 3.2 Ampliar del 2026-12-04 al 2026-12-08.
- [x] 3.3 Ampliar del 2026-12-09 al 2026-12-13.
- [x] 3.4 Ampliar del 2026-12-14 al 2026-12-18.
- [x] 3.5 Ampliar del 2026-12-19 al 2026-12-23.
- [x] 3.6 Ampliar del 2026-12-24 al 2026-12-27.

## 4. Revisión a fondo del contenido añadido

Cada tarea aplica las dos fases de la decisión 6 de design.md. La fase automática revisa todos los avisos de `content:check` y deja cada uno resuelto o aceptado. La fase manual recorre pregunta a pregunta la lista de comprobación completa. Verificación de cada tarea: en este fichero se anota, por día, cuántas respuestas se han corregido, cuántas se han quitado y cuántos tiers se han cambiado, y `pnpm content:check` sigue sin errores.

Con el umbral de la tarea 2.5 quedan 189 avisos. Todos se han revisado: son pares distintos (Rana/Rata, Bazo/Brazo, Irlanda/Islandia, PlayStation 2–5…) y se aceptan, salvo Rosaleda/Rosales, que era variante y se quita. Los plurales en -ces (Lápices, Altavoces, Peces, Disfraces, Estrellas fugaces, Poner luces) se dejan en plural porque es la forma que se escribe en esas preguntas. Ninguna revisión ha cambiado tiers.

- [x] 4.1 Revisar del 2026-11-29 al 2026-12-03.
  - 11-29: 4 quitadas (Búfalo, Emú, Zorro, Murciélago: no se ven en una granja). 11-30: 5 quitadas (Balón prisionero no es deporte; Colonia, Peine, Lupa, Silbato no van en la mochila). 12-01: 1 quitada (Tiburón en la playa). 12-02: 1 corregida (Theremin → Theremín). 12-03: 1 corregida (Coches → Jugar a los coches), 1 quitada (Ratón).
- [x] 4.2 Revisar del 2026-12-04 al 2026-12-08.
  - 12-04: 3 quitadas (Paco de Lucía no es cantante; Jengibre y Alcaparras no son hortalizas). 12-05: 1 quitada (Bang Bang, sin confirmar). 12-06: sin cambios. 12-07: 1 quitada (Azúcar). 12-08: 3 quitadas (Portero automático, Tarjetero, Rosaleda).
- [x] 4.3 Revisar del 2026-12-09 al 2026-12-13.
  - 12-09 y 12-10: sin cambios. 12-11: 1 quitada (Red Bull no tiene alas). 12-12: 1 quitada (Xilófono no tiene teclas). 12-13: 2 quitadas (Báscula no se compra; Ángeles en el cielo). Fechas de las películas de los 80 comprobadas.
- [x] 4.4 Revisar del 2026-12-14 al 2026-12-18.
  - 12-14: 1 quitada (Carretera). 12-15: 2 quitadas (Carniceros y Pescaderos, variantes de Carnicería y Pescadería). 12-16 a 12-18: sin cambios.
- [x] 4.5 Revisar del 2026-12-19 al 2026-12-23.
  - 12-19: 1 quitada (Weikis, sin confirmar). 12-20: 2 quitadas (Clarinete y Saxofón tienen llaves, no botones). 12-21 a 12-23: sin cambios.
- [x] 4.6 Revisar del 2026-12-24 al 2026-12-27.
  - 12-24: 3 quitadas (Bakalao es de los 90; Pulseras de goma sin confirmar; Valla). 12-25: 5 quitadas (Folio y Sobre no tienen números; Super Mario; Cromos de fútbol, variante; Mano negra, ambiguo). 12-26: 6 quitadas (Ghostbusters y Sonic sin confirmar como recreativa; Máquina de bolas, variante de Pinball; Idea; Trufas; Vid, variante de Viña). 12-27: 2 quitadas (Radio y Contactos, variantes en el Nokia).
- [x] 4.7 Pasada final sobre los días ampliados: no hay respuestas repetidas como variante entre preguntas del mismo día que confundan, y cada pregunta está dentro de su rango de tamaño. Verificación: un script de solo lectura lista el número de respuestas por pregunta y el reparto de tiers, y el resultado se anota aquí.
  - 29 días, 87 preguntas, 7016 respuestas (7094 con el día congelado). Entre 50 y 150 por pregunta; ninguna fuera de rango.
  - Reparto: siempre 797, ayer 1448, retro 2567, vintage 2117, reliquia 87 (una por pregunta).
  - 27 respuestas aparecen en dos preguntas del mismo día (Socorrista en profesiones y playa, Ventilador en frías y ruido…). Cada una es correcta en las dos y se validan por separado, así que se aceptan.
- [x] 4.8 Segunda revisión completa (2026-11-28, tras el merge de #10): corrección y tier de cada respuesta frente a las que ya existían en su pregunta. Verificación: `pnpm content:check` sin errores, entre 50 y 150 respuestas por pregunta y tests en verde.
  - 36 tiers ajustados, casi todos un nivel hacia abajo (Taza y Grifo de siempre a ayer; Frontenis, Economista, Lavadora y Marciano de ayer a retro…). Tres son respuestas que ya existían y tenían un error claro: Porsche y Jaguar de vintage a retro, y Lápiz (en casete) de vintage a ayer.
  - 20 quitadas: cosas que el móvil no sustituyó (Ordenador, Correo electrónico, Disquete, Módem); instrumentos con llaves y no teclas (Clarinete, Saxofón, Flauta travesera); personajes de The Muppet Show, que no es española (Teleñecos, Peggy, Animal, Gonzo, Fozzie); Twister no es de mesa; Monasterio de Montserrat, variante de Montserrat; Rebelde Way y Paquito el Chocolatero no son propios de los 2000; Setas y Champiñones no se plantan; Pijama nuevo; Tetris en el Nokia.
  - 5 añadidas para no bajar de 50: Interfono, Báscula y Máquina Perkins (teclas); Los Trotamúsicos y Los Chiripitifláuticos (tele infantil española).
  - 3 etiquetas cambiadas a la forma que se escribe: Campana extractora → Campana (cocina y electrodomésticos) y Cubo de basura → Cubo de la basura.
  - Resultado: 7001 respuestas en los días ampliados (7079 con el día congelado).

## 5. Carga y comprobación

- [x] 5.1 Volver a consultar los días jugados en dev. Si alguno ampliado ya se ha jugado, restaurar su fichero desde git y mover `EXPANDED_FROM`. Después, `pnpm content:push --env dev`. Verificación: el push termina con `created`/`updated`/`unchanged` y sin `day_already_played`.
  - 2026-11-28 (dev): solo se ha jugado el 2026-11-28. Push: `30 días (1 unchanged, 29 updated)`.
  - Lectura posterior en dev: 7016 respuestas en los días ampliados (7094 en total), 87 preguntas, 87 Reliquias, mínimo 50 por pregunta.
- [ ] 5.2 Jugar en dev un día ampliado: se aceptan respuestas nuevas de varios tiers, "moneda" sugiere "Monedas" (o el caso equivalente de ese día) y el revelado muestra la Reliquia correcta. Verificación: partida completada en dev.
  - Pendiente: el primer día ampliado (2026-11-29) no se puede jugar hasta las 09:00 de Madrid del 2026-11-29.
  - Adelantado con una lectura en dev que reproduce la regla de `suggest_answer` sobre la granja del 2026-11-29: "yeguas" → Yegua, "borregos" → Borrego, "cigueña" → Cigüeña, "pinatda" → Pintada (Reliquia), "xyz" → nada. "codornices" no sugiere Codorniz: es el hueco -z/-ces ya previsto en design.md (riesgos).
- [x] 5.3 Repetir la comprobación de días jugados en prod y ejecutar `pnpm content:push --env prod --confirm-prod`. Verificación: el push termina sin errores.
  - 2026-11-28 (prod): solo se ha jugado el 2026-11-28. Push: `30 días (1 unchanged, 29 updated)`.
  - Lectura posterior en prod: 7016 respuestas en los días ampliados (7094 en total), 87 Reliquias.

## Workflow follow-up

- Archivar el cambio cuando el contenido esté cargado en prod.
