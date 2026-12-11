// Edge Function account-code: crea (o sustituye) el código de cuenta del
// jugador de la sesión (specs player-account y platform-security; cambio
// cuenta-con-codigo, design.md, decisión 3).
//
// El código es un email sintético más una contraseña que se ponen con la API
// de administración de Auth. La cuenta deja de ser anónima, no se envía ningún
// email y se revocan todas sus sesiones: el cliente vuelve a entrar con el
// código nuevo, y los demás dispositivos quedan fuera.
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  accountCodeCredentials,
  formatAccountCode,
  generateAccountCode,
} from '../_shared/accountCode.ts';

/** Un código por minuto y cuenta. */
const RATE_LIMIT_MS = 60_000;
/** Reintentos si el identificador del código ya existe (30 bits: improbable). */
const MAX_ATTEMPTS = 3;
const ISSUED_AT_KEY = 'account_code_issued_at';

// Sin cookies: la función solo acepta el JWT del jugador en Authorization, así
// que abrirla a cualquier origen no permite peticiones en nombre de nadie.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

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

const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', secretKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return json(405, { error: 'method_not_allowed' });
  }

  // La plataforma deja pasar también las claves públicas en Authorization: el
  // usuario se comprueba aquí y siempre es el de la sesión, nunca uno que
  // venga en la petición.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (token === '') return json(401, { error: 'unauthorized' });
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError !== null || auth.user === null) return json(401, { error: 'unauthorized' });
  const user = auth.user;

  const issuedAt = Date.parse(String(user.app_metadata[ISSUED_AT_KEY] ?? ''));
  if (Number.isFinite(issuedAt) && Date.now() - issuedAt < RATE_LIMIT_MS) {
    return json(429, { error: 'too_many_requests' });
  }

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const code = generateAccountCode();
    const { email, password } = accountCodeCredentials(code);
    const { error } = await admin.auth.admin.updateUserById(user.id, {
      email,
      email_confirm: true,
      password,
      app_metadata: { [ISSUED_AT_KEY]: new Date().toISOString() },
    });
    if (error === null) {
      return json(200, { code: formatAccountCode(code) });
    }
    if (error.code !== 'email_exists') {
      console.error('account-code: updateUserById', error.code, error.status);
      return json(500, { error: 'internal_error' });
    }
  }
  console.error('account-code: identificador repetido tras varios intentos');
  return json(500, { error: 'internal_error' });
});
