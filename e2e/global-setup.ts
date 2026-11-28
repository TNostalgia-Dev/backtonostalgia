// Prepara Supabase local para los tests E2E: carga e2e/fixtures/day.json como
// reto del día de juego actual. Necesita Supabase local arrancado
// (pnpm db:start) y, para repetirlo con otro contenido, una base de datos
// limpia (pnpm db:reset): un día ya jugado no se puede modificar.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/api/database.types.ts';

const FIXTURE = path.resolve(import.meta.dirname, 'fixtures/day.json');

function localSupabase(): { url: string; key: string } {
  // El binario del proyecto (en Windows, node_modules\.bin\supabase.cmd vía la shell).
  const cli = path.join('node_modules', '.bin', 'supabase');
  const output = execSync(`${cli} status --output json`, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const status = JSON.parse(output.slice(output.indexOf('{'))) as {
    API_URL: string;
    SECRET_KEY: string;
  };
  return { url: status.API_URL, key: status.SECRET_KEY };
}

export default async function globalSetup(): Promise<void> {
  const { url, key } = localSupabase();
  const supabase = createClient<Database>(url, key, { auth: { persistSession: false } });

  const { data: date, error: dateError } = await supabase.rpc('current_challenge_date');
  if (dateError !== null) throw new Error(`current_challenge_date: ${dateError.message}`);

  const content = JSON.parse(readFileSync(FIXTURE, 'utf8')) as { questions: unknown };
  const { error } = await supabase.rpc('content_upsert_day', {
    p_date: date,
    p_number: 1,
    p_questions:
      content.questions as Database['public']['Functions']['content_upsert_day']['Args']['p_questions'],
  });
  if (error !== null) {
    throw new Error(
      `No se pudo cargar el reto de prueba (${date}): ${error.message}. Prueba con pnpm db:reset.`,
    );
  }
  process.env.E2E_CHALLENGE_DATE = date;
}
