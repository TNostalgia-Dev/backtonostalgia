// pnpm content:facts:candidates (--query "<búsqueda>" | --article "<Título>" [--lang es]) [--limit 15] [--dir <carpeta>]
//
// Con --query busca en Wikimedia Commons; con --article toma las imágenes del
// artículo de Wikipedia del tema (no depende de la búsqueda de Commons, que a
// veces está saturada). En los dos casos se queda con las imágenes de licencia válida y
// genera una hoja de miniaturas numeradas en .cache/candidates/<búsqueda>.png
// del repositorio del contenido, para elegir mirando (cambio
// ampliar-hechos-por-ano, design.md, decisión 5). La elegida se pone con
// content:facts:set-image.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { createDownloader, createHttpFetcher, DEFAULT_USER_AGENT, USER_AGENT_ENV } from './http.ts';
import { resolveFactsDir } from './load.ts';
import {
  articleImages,
  candidates,
  ManualImageFailure,
  SearchBusy,
  searchCommons,
} from './manualImage.ts';
import { buildSheet } from './sheet.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    dir: { type: 'string' },
    query: { type: 'string' },
    article: { type: 'string' },
    lang: { type: 'string', default: 'es' },
    limit: { type: 'string', default: '15' },
  },
});

const query = values.query?.trim() ?? '';
const article = values.article?.trim() ?? '';
if ((query === '') === (article === '')) {
  fail(
    'Uso: pnpm content:facts:candidates (--query "<búsqueda>" | --article "<Título>" [--lang es]) [--limit 15]',
  );
}
if (!/^[a-z-]{2,12}$/.test(values.lang)) fail('--lang debe ser un código de idioma (es, en…)');
const limit = Number(values.limit);
if (!Number.isInteger(limit) || limit < 1 || limit > 50) fail('--limit debe ir de 1 a 50');

const cacheRoot = path.join(path.dirname(resolveFactsDir(values.dir)), '.cache');
const userAgent = process.env[USER_AGENT_ENV] ?? DEFAULT_USER_AGENT;
const fetcher = createHttpFetcher({ userAgent, cacheDir: cacheRoot, delayMs: 500 });
/** La búsqueda no se guarda en caché: sus resultados cambian y un error no debe quedarse. */
const searcher = createHttpFetcher({ userAgent, delayMs: 500 });
const SEARCH_ATTEMPTS = 4;
const BUSY_WAIT_MS = 15_000;

async function search(): Promise<string[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await searchCommons(searcher, query, limit);
    } catch (error) {
      if (!(error instanceof SearchBusy) || attempt >= SEARCH_ATTEMPTS) throw error;
      console.warn(`  Commons está ocupado; reintento en ${String(BUSY_WAIT_MS / 1000)} s`);
      await new Promise((resolve) => setTimeout(resolve, BUSY_WAIT_MS * attempt));
    }
  }
}
const download = createDownloader({ userAgent, delayMs: 300 });
const thumbsDir = path.join(cacheRoot, 'thumbs');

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

let files: string[];
try {
  files =
    article === '' ? await search() : await articleImages(searcher, values.lang, article, limit);
} catch (error) {
  if (error instanceof ManualImageFailure) fail(error.message);
  throw error;
}
const found = await candidates(fetcher, files);
const label = article === '' ? query : `${values.lang}-${article}`;
if (found.length === 0) fail(`Ninguna imagen de licencia válida para «${label}»`);

const { png } = await buildSheet(
  found.map((candidate, i) => ({
    id: `#${String(i + 1)}`,
    text: `${candidate.file.replace(/^File:/, '')} · ${candidate.image.license}`,
    image: candidate.image,
  })),
  cachedImage,
);
const slug = label
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '-')
  .slice(0, 60);
const out = path.join(cacheRoot, 'candidates', `${slug}.png`);
await mkdir(path.dirname(out), { recursive: true });
await writeFile(out, png);

found.forEach((candidate, i) => {
  console.log(
    `#${String(i + 1)}  ${candidate.file}  ·  ${candidate.image.license}  ·  ${candidate.image.author ?? 'sin autor'}`,
  );
});
console.log(`✓ ${String(found.length)} candidatas · hoja ${out}`);
