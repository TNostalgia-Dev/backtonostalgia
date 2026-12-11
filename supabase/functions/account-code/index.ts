// Edge Function account-code: crea (o sustituye) el código de cuenta del
// jugador de la sesión (specs player-account y platform-security; cambio
// cuenta-con-codigo, design.md, decisión 3). La lógica está en
// ../_shared/accountCodeHandler.ts; aquí solo se leen las variables de entorno.
import { createAccountCodeHandler } from '../_shared/accountCodeHandler.ts';

/** Clave secreta: la nueva (SUPABASE_SECRET_KEYS) o la heredada (service_role). */
function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (keys) {
    const parsed = JSON.parse(keys) as Record<string, string>;
    if (parsed.default) return parsed.default;
  }
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!legacy) throw new Error('Falta la clave secreta de Supabase');
  return legacy;
}

Deno.serve(
  createAccountCodeHandler({
    supabaseUrl: Deno.env.get('SUPABASE_URL') ?? '',
    secretKey: secretKey(),
    fetch,
  }),
);
