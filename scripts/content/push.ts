// pnpm content:push --env local|dev|prod [--dir <carpeta>] [--from AAAA-MM-DD] [--todos]
//
// Valida los días del contenido (repositorio privado; ver load.ts) y carga cada día con public.content_upsert_day
// (una transacción por día). Es idempotente: volver a ejecutarlo deja los
// mismos datos. Con --from solo se cargan los días desde esa fecha (los
// anteriores se validan igual, para numerar). Los avisos se muestran solo de los
// días posteriores al día de juego en curso, salvo con --todos. Solo se ejecuta desde la máquina de un desarrollador, nunca en
// CI (design.md, decisión 8). No carga nada si un día no jugado está citado en
// el repositorio público (publicCitations.ts).
//
// La clave secreta no se guarda en ningún fichero: se pide al Supabase CLI
// (supabase status en local; supabase projects api-keys en dev y prod, que
// requiere haber hecho supabase login). También se pueden pasar
// SUPABASE_URL y SUPABASE_SECRET_KEY como variables de entorno.
import { parseArgs } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../src/api/database.types.ts';
import { credentials } from './credentials.ts';
import { dateFromFileName } from './schema.ts';
import {
  ContentDirMissing,
  formatIssue,
  gameDayAt,
  loadContent,
  printWarnings,
  resolveContentDir,
} from './load.ts';
import { findPublicCitations, PublicFilesUnavailable } from './publicCitations.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    env: { type: 'string' },
    dir: { type: 'string' },
    'confirm-prod': { type: 'boolean', default: false },
    from: { type: 'string' },
    todos: { type: 'boolean', default: false },
  },
});

const env = values.env;
if (env !== 'local' && env !== 'dev' && env !== 'prod') {
  fail('Uso: pnpm content:push --env local|dev|prod');
}
if (env === 'prod' && !values['confirm-prod']) {
  fail('Para cargar en producción añade --confirm-prod');
}

const from = values.from;
if (from !== undefined && dateFromFileName(`${from}.json`) === null) {
  fail('--from debe ser una fecha AAAA-MM-DD');
}

const today = gameDayAt(new Date());
let loaded;
let citations;
try {
  loaded = await loadContent(resolveContentDir(values.dir));
  citations = await findPublicCitations(loaded.days, today);
} catch (error) {
  if (error instanceof ContentDirMissing || error instanceof PublicFilesUnavailable) {
    fail(error.message);
  }
  throw error;
}
const { warnings, days } = loaded;
const issues = [...loaded.issues, ...citations];
if (issues.length > 0) {
  for (const issue of issues) {
    console.error(`  ✗ ${formatIssue(issue)}`);
  }
  fail(`Contenido no válido (${String(issues.length)} problemas). No se ha cargado nada.`);
}

printWarnings(warnings, { since: values.todos ? null : today });

const { url, key } = credentials(env);
const supabase = createClient<Database>(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const summary: Record<string, number> = {};
const selected = from === undefined ? days : days.filter((day) => day.date >= from);
for (const day of selected) {
  const { data, error } = await supabase.rpc('content_upsert_day', {
    p_date: day.date,
    p_number: day.number,
    p_questions: day.content.questions,
  });
  if (error) {
    fail(`${day.date}: ${error.message}`);
  }
  summary[data] = (summary[data] ?? 0) + 1;
  console.log(`  ${day.date} #${String(day.number)}: ${data}`);
}

const totals = Object.entries(summary)
  .map(([status, count]) => `${String(count)} ${status}`)
  .join(', ');
console.log(
  `✓ ${env}: ${String(selected.length)} días (${totals === '' ? 'nada que cargar' : totals})`,
);
