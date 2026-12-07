# Tasks

Todo el trabajo es en el repositorio de contenido (`backtonostalgia-contenido`) y en la carga a dev y prod. Este repositorio solo recibe la spec al archivar. Un día ya jugado no se cambia: cada bloque se carga en prod antes de las 09:00 de su primer día; si no llega, se salta ese día.

## 1. Aviso de rareza en el generador

- [ ] 1.1 En `generador/lib.js`, calcular las entradas de `obvias` que llegan a una respuesta `vintage` o `reliquia`, e imprimirlas en `writeDay` como `revisar rareza: …` tras la línea de la pregunta (design, decisión 1). En `sonda.js`, añadir la rareza a las entradas OK. Tests en `generador/lib.test.js`:
  - una obvia que es la Reliquia sale en el aviso;
  - un alias común de una respuesta `vintage` sale con la flecha a su forma principal;
  - una respuesta `retro` no sale.

  Verificar que `node --test generador/` pasa.
- [ ] 1.2 Documentar en `generador/README.md` la regla (spec "Rareza de lo que se escribe primero") y el criterio de revisión (design, decisión 2). Commit sin Co-Authored-By.

## 2. Revisión de los días aún no jugados

Para cada día, y cada aviso de `revisar rareza`, aplicar el criterio de la decisión 2:

- subir de rareza;
- mover o crear la respuesta para el alias común;
- o quitar de `obvias` si era relleno;
- si sale la Reliquia, elegir otra.

Después, regenerar el día y ejecutar `node generador/sonda.js AAAA-MM-DD` (todo OK) y `bash generador/check-day.sh AAAA-MM-DD` (✓, una sola Reliquia). Verificar que el día no da avisos de `revisar rareza`, salvo los que se decidan mantener, anotados en el commit.

- [ ] 2.1 Días desde el primero aún no jugado hasta el 12 de diciembre. `pnpm content:push --env dev --from <primer día>` desde el repositorio del juego: los días revisados salen `updated`. Commit sin Co-Authored-By que resuma, por día, qué subió de rareza, qué Reliquia cambió y qué salió de `obvias`. Con el visto bueno del usuario, `content:push --env prod --confirm-prod --from <primer día>` antes de las 09:00 del primer día del bloque.
- [ ] 2.2 Días 13 a 19, igual que 2.1. En prod, antes de las 09:00 del 13 de diciembre.
- [ ] 2.3 Días 20 a 27, igual que 2.1. En prod, antes de las 09:00 del 20 de diciembre.

## 3. Entrega

- [ ] 3.1 Comprobar con `node generador/sonda.js` en los días del 9 al 27 que no queda ninguna Reliquia entre las respuestas alcanzadas por `obvias` y que solo quedan los Vintage marcados como mantenidos. Contar los avisos de `revisar rareza` antes y después, y anotarlos en el PR del archivo del cambio.
