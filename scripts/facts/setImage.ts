// pnpm content:facts:set-image --year AAAA --id AAAA-NN (--file "File:…" | --illustration) [--alt "…"] [--dir <carpeta>]
//
// Pone en un hecho la imagen de Commons elegida a mano (fuente "manual"), con
// la licencia, el autor y las URLs leídos de Commons, o la ilustración con
// --illustration (cambio ampliar-hechos-por-ano, design.md, decisión 5). Falla
// si la licencia del fichero no es válida. La imagen anterior pasa a
// rejected_images y el hecho queda pendiente de revisión.
import path from 'node:path';
import { parseArgs } from 'node:util';
import { createHttpFetcher, DEFAULT_USER_AGENT, USER_AGENT_ENV } from './http.ts';
import { readYear, resolveFactsDir, writeYear } from './load.ts';
import { ManualImageFailure, setFactImage } from './manualImage.ts';
import { commonsFile } from './sources/commons.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    dir: { type: 'string' },
    year: { type: 'string' },
    id: { type: 'string' },
    file: { type: 'string' },
    alt: { type: 'string' },
    illustration: { type: 'boolean', default: false },
  },
});

const usage =
  'Uso: pnpm content:facts:set-image --year AAAA --id AAAA-NN (--file "File:…" --alt "…" | --illustration)';
if (values.year === undefined || !/^[0-9]{4}$/.test(values.year) || values.id === undefined) {
  fail(usage);
}
if (values.illustration === (values.file !== undefined)) fail(usage);
const alt = values.alt?.trim();
if (values.file !== undefined && (alt === undefined || alt === '')) {
  fail('Escribe el texto alternativo de la imagen con --alt "…"');
}

const dir = resolveFactsDir(values.dir);
const year = Number(values.year);
let image = null;
if (values.file !== undefined) {
  const userAgent = process.env[USER_AGENT_ENV] ?? DEFAULT_USER_AGENT;
  const fetcher = createHttpFetcher({
    userAgent,
    cacheDir: path.join(path.dirname(dir), '.cache'),
    delayMs: 500,
  });
  const found = await commonsFile(fetcher, values.file.replace(/_/g, ' '), 'manual');
  if (found === null) {
    fail(`${values.file}: no existe o su licencia no es válida (o le falta autor)`);
  }
  image = { ...found, alt: alt ?? found.alt };
}

try {
  await writeYear(dir, setFactImage(await readYear(dir, year), values.id, image));
} catch (error) {
  if (error instanceof ManualImageFailure) fail(error.message);
  throw error;
}
console.log(
  image === null
    ? `✓ ${values.id}: ilustración (pendiente de revisión)`
    : `✓ ${values.id}: ${image.license} · ${image.author ?? 'sin autor'} · ${image.page_url} (pendiente de revisión)`,
);
