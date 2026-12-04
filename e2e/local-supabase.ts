// Supabase local para los tests E2E (pnpm db:start): URL y claves según el
// Supabase CLI, para no depender de .env.local, que en local suele apuntar a
// Supabase dev.
import { execSync } from 'node:child_process';
import path from 'node:path';

export interface LocalSupabase {
  url: string;
  publishableKey: string;
  secretKey: string;
  /** Mailpit, donde Supabase local deja los emails (e2e/auth-links.spec.ts). */
  mailpitUrl: string;
}

export function localSupabase(): LocalSupabase {
  // El binario del proyecto (en Windows, node_modules\.bin\supabase.cmd vía la shell).
  const cli = path.join('node_modules', '.bin', 'supabase');
  let output: string;
  try {
    output = execSync(`${cli} status --output json`, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch {
    throw new Error('Los e2e necesitan Supabase local: pnpm db:start');
  }
  const status = JSON.parse(output.slice(output.indexOf('{'))) as {
    API_URL: string;
    PUBLISHABLE_KEY: string;
    SECRET_KEY: string;
    MAILPIT_URL?: string;
  };
  return {
    url: status.API_URL,
    publishableKey: status.PUBLISHABLE_KEY,
    secretKey: status.SECRET_KEY,
    mailpitUrl: status.MAILPIT_URL ?? '',
  };
}

/** Solo 127.0.0.1 o localhost: los e2e sobrescriben el reto del día. */
export function isLocalUrl(url: string): boolean {
  const { hostname } = new URL(url);
  return hostname === '127.0.0.1' || hostname === 'localhost';
}
