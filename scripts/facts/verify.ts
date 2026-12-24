// pnpm content:facts:verify [--from AAAA] [--to AAAA] [--dir <carpeta>] [--links-only]
//
// Comprueba los enlaces "Más información" de los años del rango y genera, para
// cada año, la hoja de miniaturas .cache/verify/AAAA.png en el repositorio del
// contenido (spec year-facts, "Comprobación de enlaces e imágenes"; cambio
// ampliar-hechos-por-ano, design.md, decisión 3). Falla si algún enlace no
// existe o es una desambiguación. Las miniaturas se guardan en .cache/thumbs/
// para no volver a descargarlas.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  createDownloader,
  createHttpFetcher,
  createStatusChecker,
  DEFAULT_USER_AGENT,
  USER_AGENT_ENV,
} from './http.ts';
import { checkLinks } from './links.ts';
import {
  FactsDirMissing,
  formatIssue,
  loadFacts,
  parseRange,
  printWarnings,
  resolveFactsDir,
  yearsInRange,
} from './load.ts';
import type { FactsIssue } from './schema.ts';
import { buildSheet } from './sheet.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    dir: { type: 'string' },
    from: { type: 'string' },
    to: { type: 'string' },
    'links-only': { type: 'boolean', default: false },
  },
});

let range: { from?: number; to?: number };
try {
  range = parseRange(values.from, values.to);
} catch (error) {
  fail((error as Error).message);
}

const dir = resolveFactsDir(values.dir);
let loaded;
try {
  loaded = await loadFacts(dir);
} catch (error) {
  if (error instanceof FactsDirMissing) fail(error.message);
  throw error;
}
if (loaded.issues.length > 0) {
  for (const issue of loaded.issues) console.error(`  ✗ ${formatIssue(issue)}`);
  fail('Los hechos no son válidos: corrígelos con content:facts:check antes de comprobarlos');
}

const userAgent = process.env[USER_AGENT_ENV] ?? DEFAULT_USER_AGENT;
const wikimedia = createHttpFetcher({ userAgent, delayMs: 500 });
const checker = {
  getJson: (url: string) => wikimedia.getJson(url),
  getStatus: createStatusChecker({ userAgent, delayMs: 500 }),
};

const cacheRoot = path.join(path.dirname(dir), '.cache');
const thumbsDir = path.join(cacheRoot, 'thumbs');
const sheetsDir = path.join(cacheRoot, 'verify');
const download = createDownloader({ userAgent, delayMs: 300 });

async function cachedImage(url: string): Promise<Buffer> {
  const file = path.join(thumbsDir, createHash('sha256').update(url).digest('hex').slice(0, 32));
  try {
    return await readFile(file);
  } catch {
    const data = await download(url);
    await mkdir(thumbsDir, { recursive: true });
    await writeFile(file, data);
    return data;
  }
}

const issues: FactsIssue[] = [];
const warnings: FactsIssue[] = [];
const years = yearsInRange(loaded.years, range.from, range.to);
for (const year of years) {
  const file = `${String(year.year)}.json`;
  const links = await checkLinks(checker, file, year.facts);
  issues.push(...links.issues);
  warnings.push(...links.warnings);
  let note = '';
  if (!values['links-only']) {
    const { png, cells } = await buildSheet(year.facts, cachedImage);
    await mkdir(sheetsDir, { recursive: true });
    const out = path.join(sheetsDir, `${String(year.year)}.png`);
    await writeFile(out, png);
    const errors = cells.filter((cell) => cell.state === 'error').map((cell) => cell.id);
    for (const id of errors) {
      issues.push({ file, path: `${id}.image`, message: `${id}: no se puede descargar la imagen` });
    }
    note = ` · hoja ${out}`;
  }
  console.log(`  ${String(year.year)}: ${String(year.facts.length)} hechos${note}`);
}

printWarnings(warnings);
if (issues.length > 0) {
  console.error(`Problemas (${String(issues.length)}):`);
  for (const issue of issues) console.error(`  ✗ ${formatIssue(issue)}`);
  process.exit(1);
}
console.log(`✓ ${String(years.length)} años comprobados, sin problemas`);
