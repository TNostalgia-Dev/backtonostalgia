// pnpm content:facts:images [--from AAAA] [--to AAAA] [--dir <carpeta>]
//
// Busca en cascada (Wikidata → Commons → Openverse) una imagen candidata para
// cada hecho sin imagen y sin revisar, y la escribe en su fichero con un texto
// alternativo propuesto. La revisión (content:facts:review) la aprueba o la
// rechaza. Las respuestas de las APIs se guardan en .cache/ del repositorio del
// contenido (ignorada por git). El User-Agent sale de BN_FACTS_USER_AGENT:
// Wikimedia pide que incluya un contacto (design.md, decisión 7).
import { appendFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { emptySummary, fillYearImages, formatSummary } from './cascade.ts';
import { createHttpFetcher, DEFAULT_USER_AGENT, USER_AGENT_ENV } from './http.ts';
import {
  FactsDirMissing,
  listYears,
  parseRange,
  readYear,
  resolveFactsDir,
  writeYear,
} from './load.ts';
import { OPENVERSE_DELAY_MS } from './sources/openverse.ts';
import { defaultSources } from './sources/index.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: { dir: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' } },
});

let range: { from?: number; to?: number };
try {
  range = parseRange(values.from, values.to);
} catch (error) {
  fail((error as Error).message);
}

const dir = resolveFactsDir(values.dir);
let years;
try {
  years = await listYears(dir);
} catch (error) {
  if (error instanceof FactsDirMissing) fail(error.message);
  throw error;
}

/** La caché va en el repositorio del contenido, fuera de git. */
const contentRoot = path.dirname(dir);
const cacheDir = path.join(contentRoot, '.cache');
const gitignore = path.join(contentRoot, '.gitignore');
const ignored = await readFile(gitignore, 'utf8').catch(() => '');
if (!ignored.split(/\r?\n/).some((line) => line.trim() === '.cache/')) {
  await appendFile(gitignore, `${ignored === '' || ignored.endsWith('\n') ? '' : '\n'}.cache/\n`);
}

const userAgent = process.env[USER_AGENT_ENV] ?? DEFAULT_USER_AGENT;

const sources = defaultSources({
  wikimedia: createHttpFetcher({ userAgent, cacheDir, delayMs: 1000 }),
  openverse: createHttpFetcher({ userAgent, cacheDir, delayMs: OPENVERSE_DELAY_MS }),
});

const selected = years.filter(
  (year) =>
    (range.from === undefined || year >= range.from) &&
    (range.to === undefined || year <= range.to),
);
const summary = emptySummary();
for (const year of selected) {
  const result = await fillYearImages(await readYear(dir, year), sources, summary);
  await writeYear(dir, result.file);
  console.log(`  ${String(year)}: ${formatSummary(summary)}`);
}
console.log(`✓ ${String(selected.length)} años · ${formatSummary(summary)}`);
