# Proposal

## Why

Hoy hay 356 hechos para 227 años (de 1 a 3 por año), así que quien cae varias veces en el mismo año ve casi siempre el mismo hecho. Además, algunas imágenes no muestran el hecho que se cuenta: salen la imagen del tema en Wikidata, un retrato genérico o algo de otra época. Por ejemplo, para el AVE Madrid-Sevilla de 1992 sale un tren Avant de años después. Queremos al menos 10 hechos por año, cada uno con una imagen que corresponda de verdad al hecho, y publicarlos en producción.

## What Changes

- **Al menos 10 hechos por año, de 1800 a 2026.** Se añaden unos 1.900 hechos nuevos en el repositorio privado del contenido (`years/AAAA.json`), por tandas de década. Cada año tiene al menos 4 hechos de España o de Latinoamérica, siempre con el criterio positivo que ya existe.
- **Repaso de los 356 hechos actuales.** Se comprueban su texto, su fecha y su enlace, y se cambia cada imagen que no corresponda al hecho.
- **Imagen correspondiente al hecho.** Regla nueva para elegir la imagen, de mejor a peor:
  1. una foto del momento o del objeto del hecho;
  2. la obra misma;
  3. la persona protagonista, solo si el hecho trata de esa persona;
  4. la ilustración de la categoría, antes que una imagen que no corresponda.

  Cada imagen se mira antes de aprobarla.
- **Revisión por el agente con criterios escritos.** La revisión antes de publicar deja de exigir que la haga una persona en la hoja. La puede hacer el agente que prepara el contenido, siempre que compruebe los criterios escritos: dato y fecha en la fuente, enlace existente y del tema, imagen mirada y correspondiente, y licencia válida. La hoja de revisión sigue disponible y la huella sigue devolviendo a pendiente cualquier hecho cambiado.
- **Avisos de la validación.** El aviso de "pocos hechos" pasa del objetivo de 20 al mínimo de 10 hechos por año.
- **Herramientas de contenido nuevas:**
  - `content:facts:verify` comprueba que cada enlace "Más información" existe y no es una página de desambiguación, y genera una hoja de miniaturas por año para mirar las imágenes;
  - `content:facts:approve` marca como revisados los hechos indicados que han pasado la revisión.
- **Publicación en producción.** Los hechos se cargan primero en dev, se comprueban en el navegador y después se cargan en prod.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `year-facts`:
  - "Rango de años de los hechos" fija un mínimo editorial de 10 hechos por año, que se avisa sin fallar;
  - "Revisión antes de publicar" admite la revisión del agente con criterios escritos;
  - requisito nuevo "Imagen correspondiente al hecho";
  - requisito nuevo "Comprobación de enlaces e imágenes".

## Impact

- **Contenido** (repositorio privado `backtonostalgia-contenido`, `years/`): unos 1.900 hechos nuevos y correcciones de texto, enlace e imagen en los actuales.
- **Scripts:**
  - `scripts/facts/schema.ts` cambia el aviso de pocos hechos;
  - comandos nuevos `content:facts:verify` y `content:facts:approve`, con sus tests.
- **Datos publicados:**
  - la tabla `year_facts` y el bucket `year-facts` en dev y prod;
  - los ficheros `credits/<década>.json` de todas las décadas.

  No hay migraciones.
- **Frontend:** sin cambios. `get_day_results` ya elige al azar entre los hechos publicados del año.
- **Partidas ya jugadas:** conservan su hecho salvo que se retire. Si se retira, se elige otro con `on delete set null`, como hasta ahora.
