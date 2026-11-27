import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type GameClient = SupabaseClient<Database>;

let client: GameClient | undefined;

/** Cliente de Supabase con la clave pública (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY). */
export function getSupabase(): GameClient {
  if (client === undefined) {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !key) {
      throw new Error(
        'Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (copia .env.example a .env.local)',
      );
    }
    client = createClient<Database>(url, key);
  }
  return client;
}
