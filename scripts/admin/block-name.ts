// pnpm admin:block-name --env local|dev|prod [--confirm-prod] "<nombre>"
//
// Retira un nombre ofensivo del ranking global: lo bloquea para que nadie
// pueda volver a ponérselo y se lo quita a quien lo tenga, también en sus
// variantes (mayúsculas, tildes, espacios, "_", "." y "-"). El jugador conserva
// su cuenta y su progreso. Llama a public.admin_block_username con la clave
// secreta (cambio ranking-solo-con-nombre, design.md, decisiones 5 y 6). Solo
// se ejecuta desde la máquina de un desarrollador, nunca en CI.
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../src/api/database.types.ts';
import { credentials } from '../content/credentials.ts';
import { blockNameMessage, parseBlockNameArgs, type BlockNameResult } from './blockName.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const args = parseBlockNameArgs(process.argv.slice(2));
if (!args.ok) {
  fail(args.error);
}

const { url, key } = credentials(args.env);
const supabase = createClient<Database>(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data, error } = await supabase.rpc('admin_block_username', { p_username: args.name });
if (error) {
  fail(error.message);
}

const { ok, message } = blockNameMessage(args.env, data as BlockNameResult);
if (!ok) {
  fail(message);
}
console.log(`✓ ${message}`);
