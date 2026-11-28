// Prepara Supabase local para los tests E2E: carga e2e/fixtures/day.json como
// reto del día de juego actual. Necesita Supabase local arrancado
// (pnpm db:start) y, para repetirlo con otro contenido, una base de datos
// limpia (pnpm db:reset): un día ya jugado no se puede modificar.
//
// Solo se ejecuta contra Supabase local: contra dev o prod sobrescribiría el
// reto del día de verdad.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/api/database.types.ts';
import { isLocalUrl, localSupabase } from './local-supabase.ts';

const FIXTURE = path.resolve(import.meta.dirname, 'fixtures/day.json');

/** Aborta si el Supabase de los tests o el de la app no es el local. */
export function assertLocalSupabase(setupUrl: string, appUrl: string | undefined): void {
  const target = appUrl === undefined || appUrl === '' ? setupUrl : appUrl;
  if (!isLocalUrl(setupUrl) || !isLocalUrl(target) || setupUrl !== target) {
    throw new Error(
      `Los e2e solo se ejecutan contra Supabase local (pnpm db:start): cargan su propio reto ` +
        `del día con content_upsert_day y sobrescribirían el de ${target}.`,
    );
  }
}

export default async function globalSetup(): Promise<void> {
  const { url, secretKey } = localSupabase();
  assertLocalSupabase(url, process.env.E2E_SUPABASE_URL);
  const supabase = createClient<Database>(url, secretKey, { auth: { persistSession: false } });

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
