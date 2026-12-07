// pnpm content:facts:push --env local|dev|prod [--from AAAA] [--to AAAA] [--dir <carpeta>]
//
// Valida todos los hechos (en dev y prod exige al menos un hecho revisado en
// cada año de 1800 a 2026) y publica los revisados de los años del rango:
// sube al bucket year-facts las imágenes que faltan, ya preparadas (WebP, 960
// px), carga los hechos con content_upsert_year_facts y borra las imágenes
// huérfanas de cada año (spec year-facts; design.md, decisión 9). Por último
// publica los créditos de cada década tocada en credits/<década>.json. Si la
// validación falla, no publica nada. Solo desde la máquina de un desarrollador,
// nunca en CI; producción exige --confirm-prod. Las credenciales salen del
// Supabase CLI (scripts/content/credentials.ts).
import path from 'node:path';
import { parseArgs } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../src/api/database.types.ts';
import { credentials, isEnv } from '../content/credentials.ts';
import { DEFAULT_USER_AGENT, USER_AGENT_ENV } from './http.ts';
import {
  FactsDirMissing,
  formatIssue,
  loadFacts,
  parseRange,
  printWarnings,
  resolveFactsDir,
  yearsInRange,
} from './load.ts';
import { cachedPrepare, publishFacts } from './publish.ts';
import { changedSinceReview } from './schema.ts';
import { supabaseFactsStore } from './supabaseStore.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    env: { type: 'string' },
    dir: { type: 'string' },
    from: { type: 'string' },
    to: { type: 'string' },
    'confirm-prod': { type: 'boolean', default: false },
  },
});

const env = values.env;
if (!isEnv(env)) {
  fail('Uso: pnpm content:facts:push --env local|dev|prod [--from AAAA] [--to AAAA]');
}
if (env === 'prod' && !values['confirm-prod']) {
  fail('Para cargar en producción añade --confirm-prod');
}
let range: { from?: number; to?: number };
try {
  range = parseRange(values.from, values.to);
} catch (error) {
  fail((error as Error).message);
}

const dir = resolveFactsDir(values.dir);
let loaded;
try {
  loaded = await loadFacts(dir, { requireComplete: env !== 'local' });
} catch (error) {
  if (error instanceof FactsDirMissing) fail(error.message);
  throw error;
}
if (loaded.issues.length > 0) {
  for (const issue of loaded.issues) {
    console.error(`  ✗ ${formatIssue(issue)}`);
  }
  fail(`Hechos no válidos (${String(loaded.issues.length)} problemas). No se ha cargado nada.`);
}
printWarnings(loaded.warnings);

let supabaseCredentials;
try {
  supabaseCredentials = credentials(env);
} catch (error) {
  fail((error as Error).message);
}
const supabase = createClient<Database>(supabaseCredentials.url, supabaseCredentials.key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const store = supabaseFactsStore(supabase);

const userAgent = process.env[USER_AGENT_ENV] ?? DEFAULT_USER_AGENT;
async function download(url: string): Promise<Buffer> {
  const response = await fetch(url, { headers: { 'User-Agent': userAgent } });
  if (!response.ok) {
    // Se lanza (no fail()) para que publishFacts actualice antes los créditos.
    throw new Error(`No se puede descargar ${url}: HTTP ${String(response.status)}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

const selected = yearsInRange(loaded.years, range.from, range.to);
// Un hecho aprobado y cambiado después vuelve a pendiente: si ya estaba
// publicado, esta carga lo retira (y su imagen) hasta que se apruebe de nuevo.
const changed = selected.flatMap((file) => file.facts.filter(changedSinceReview)).map((f) => f.id);
if (changed.length > 0) {
  console.warn(
    `! ${String(changed.length)} hechos cambiados después de aprobarlos; si estaban publicados, ` +
      `se retiran de ${env} hasta que vuelvas a aprobarlos: ${changed.join(', ')}`,
  );
}
let summary;
try {
  summary = await publishFacts(
    selected,
    store,
    cachedPrepare(path.join(path.dirname(dir), '.cache', 'images'), download),
    (line) => {
      console.log(line);
    },
  );
} catch (error) {
  fail((error as Error).message);
}

if (summary.pending.length > 0) {
  const shown = summary.pending.slice(0, 20).join(', ');
  const more = summary.pending.length > 20 ? ` y ${String(summary.pending.length - 20)} más` : '';
  console.warn(
    `! ${String(summary.pending.length)} hechos pendientes de revisión, no publicados: ${shown}${more}`,
  );
}
console.log(
  `✓ ${env}: ${String(summary.years)} años publicados, ${String(summary.published)} hechos ` +
    `(${String(summary.changed)} cambiados, ${String(summary.deleted)} borrados), ` +
    `${String(summary.pending.length)} pendientes, ${String(summary.uploaded)} imágenes subidas, ` +
    `${String(summary.removed)} imágenes huérfanas borradas, ` +
    `${String(summary.credits)} ficheros de créditos actualizados`,
);
