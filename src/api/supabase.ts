import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type GameClient = SupabaseClient<Database>;

let client: GameClient | undefined;
let storageKey: string | undefined;

/**
 * Clave de la sesión en localStorage: la misma que supabase-js pone por defecto
 * (sb-<ref>-auth-token), para no perder las sesiones ya guardadas. Se fija aquí
 * para poder olvidar la sesión tras borrar la cuenta (forgetStoredSession).
 */
export function sessionStorageKey(url: string): string {
  return `sb-${new URL(url).hostname.split('.')[0] ?? ''}-auth-token`;
}

/**
 * Cliente de Supabase con la clave pública (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).
 * Flujo PKCE: si algún día Auth vuelve a redirigir al juego, los tokens no viajan
 * en la URL. Hoy el juego no usa enlaces de Auth (cambio cuenta-con-codigo).
 */
export function getSupabase(): GameClient {
  if (client === undefined) {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !key) {
      throw new Error(
        'Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (copia .env.example a .env.local)',
      );
    }
    storageKey = sessionStorageKey(url);
    client = createClient<Database>(url, key, { auth: { flowType: 'pkce', storageKey } });
  }
  return client;
}

/**
 * Borra la sesión guardada sin avisar al servidor. Solo para cuando la cuenta
 * ya no existe: cerrar la sesión con ella pediría /logout, que Auth rechaza
 * con 403 porque el usuario está borrado.
 */
export function forgetStoredSession(): void {
  if (storageKey !== undefined) {
    localStorage.removeItem(storageKey);
  }
}
