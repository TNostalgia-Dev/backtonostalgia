// Lógica de la Edge Function account-code (cambio cuenta-con-codigo,
// design.md, decisión 3), sin dependencias de Deno para que Vitest pueda
// probarla (src/domain/accountCodeHandler.test.ts).
//
// El código es un email sintético más una contraseña que se ponen con la API
// de administración de Auth. La cuenta deja de ser anónima, no se envía ningún
// email y se revocan todas sus sesiones: el cliente vuelve a entrar con el
// código nuevo, y los demás dispositivos quedan fuera.
//
// Habla con Auth con fetch y no con supabase-js: cargar supabase-js desde npm
// en cada arranque de la función gastaba tanta CPU que, con varias peticiones
// a la vez, el runtime la cortaba (WorkerResourceExhausted).
import { accountCodeCredentials, formatAccountCode, generateAccountCode } from './accountCode.ts';

/** Un código por minuto y cuenta. */
export const RATE_LIMIT_MS = 60_000;
/** Reintentos si el identificador del código ya existe (30 bits: improbable). */
export const MAX_ATTEMPTS = 3;
export const ISSUED_AT_KEY = 'account_code_issued_at';

// Sin cookies: la función solo acepta el JWT del jugador en Authorization, así
// que abrirla a cualquier origen no permite peticiones en nombre de nadie.
export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export interface AccountCodeDeps {
  /** URL del proyecto (SUPABASE_URL). */
  supabaseUrl: string;
  /** Clave secreta del proyecto. */
  secretKey: string;
  fetch: typeof fetch;
  now?: () => number;
  generate?: () => string;
  log?: (...args: unknown[]) => void;
}

interface AuthUser {
  id: string;
  app_metadata?: Record<string, unknown>;
}

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

/** Código de error de Auth (error_code; en versiones antiguas, code). */
async function authErrorCode(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { error_code?: unknown; code?: unknown };
    if (typeof body.error_code === 'string') return body.error_code;
    if (typeof body.code === 'string') return body.code;
  } catch {
    // Sin cuerpo JSON.
  }
  return null;
}

export function createAccountCodeHandler(
  deps: AccountCodeDeps,
): (req: Request) => Promise<Response> {
  const auth = `${deps.supabaseUrl.replace(/\/$/, '')}/auth/v1`;
  const now = deps.now ?? Date.now;
  const generate = deps.generate ?? generateAccountCode;
  const log = deps.log ?? console.error;

  /** El usuario del JWT, o null si el token no es una sesión válida. */
  async function sessionUser(token: string): Promise<AuthUser | null> {
    const response = await deps.fetch(`${auth}/user`, {
      headers: { apikey: deps.secretKey, Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return null;
    const user = (await response.json()) as Partial<AuthUser>;
    return typeof user.id === 'string' ? (user as AuthUser) : null;
  }

  function updateUser(id: string, body: Record<string, unknown>): Promise<Response> {
    return deps.fetch(`${auth}/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        apikey: deps.secretKey,
        Authorization: `Bearer ${deps.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  }

  return async (req: Request): Promise<Response> => {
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
    const user = await sessionUser(token);
    if (user === null) return json(401, { error: 'unauthorized' });

    const issuedAt = Date.parse(String(user.app_metadata?.[ISSUED_AT_KEY] ?? ''));
    if (Number.isFinite(issuedAt) && now() - issuedAt < RATE_LIMIT_MS) {
      return json(429, { error: 'too_many_requests' });
    }

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const code = generate();
      const { email, password } = accountCodeCredentials(code);
      const response = await updateUser(user.id, {
        email,
        email_confirm: true,
        password,
        app_metadata: { [ISSUED_AT_KEY]: new Date(now()).toISOString() },
      });
      if (response.ok) {
        return json(200, { code: formatAccountCode(code) });
      }
      const errorCode = await authErrorCode(response);
      if (errorCode !== 'email_exists') {
        log('account-code: PUT admin/users', errorCode, response.status);
        return json(500, { error: 'internal_error' });
      }
    }
    log('account-code: identificador repetido tras varios intentos');
    return json(500, { error: 'internal_error' });
  };
}
