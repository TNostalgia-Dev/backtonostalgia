// pnpm content:push --env local|dev|prod [--dir <carpeta>] [--from AAAA-MM-DD]
//
// Valida los días del contenido (repositorio privado; ver load.ts) y carga cada día con public.content_upsert_day
// (una transacción por día). Es idempotente: volver a ejecutarlo deja los
// mismos datos. Con --from solo se cargan los días desde esa fecha (los
// anteriores se validan igual, para numerar). Solo se ejecuta desde la máquina de un desarrollador, nunca en
// CI (design.md, decisión 8).
//
// La clave secreta no se guarda en ningún fichero: se pide al Supabase CLI
// (supabase status en local; supabase projects api-keys en dev y prod, que
// requiere haber hecho supabase login). También se pueden pasar
// SUPABASE_URL y SUPABASE_SECRET_KEY como variables de entorno.
import { execSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../src/api/database.types.ts';
import { dateFromFileName } from './schema.ts';
import {
  ContentDirMissing,
  formatIssue,
  loadContent,
  printWarnings,
  resolveContentDir,
} from './load.ts';

const PROJECTS = {
  dev: 'smoujflatfseziqygvex',
  prod: 'rpgbezszwcavivasyhui',
} as const;

type Env = 'local' | keyof typeof PROJECTS;

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function cliJson(command: string): unknown {
  const output = execSync(`supabase ${command} --output json`, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const start = Math.min(
    ...['{', '['].map((char) => output.indexOf(char)).filter((index) => index >= 0),
  );
  return JSON.parse(output.slice(start));
}

function credentials(env: Env): { url: string; key: string } {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (url !== undefined && key !== undefined) {
    return { url, key };
  }
  if (env === 'local') {
    const status = cliJson('status') as { API_URL: string; SECRET_KEY: string };
    return { url: status.API_URL, key: status.SECRET_KEY };
  }
  const ref = PROJECTS[env];
  const keys = cliJson(`projects api-keys --project-ref ${ref} --reveal`) as {
    type: string;
    api_key: string;
  }[];
  const secret = keys.find((k) => k.type === 'secret');
  if (secret === undefined) {
    fail(`El proyecto ${ref} no tiene clave secreta`);
  }
  return { url: `https://${ref}.supabase.co`, key: secret.api_key };
}

const { values } = parseArgs({
  options: {
    env: { type: 'string' },
    dir: { type: 'string' },
    'confirm-prod': { type: 'boolean', default: false },
    from: { type: 'string' },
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

let loaded;
try {
  loaded = await loadContent(resolveContentDir(values.dir));
} catch (error) {
  if (error instanceof ContentDirMissing) {
    fail(error.message);
  }
  throw error;
}
const { issues, warnings, days } = loaded;
if (issues.length > 0) {
  for (const issue of issues) {
    console.error(`  ✗ ${formatIssue(issue)}`);
  }
  fail(`Contenido no válido (${String(issues.length)} problemas). No se ha cargado nada.`);
}

printWarnings(warnings);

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
