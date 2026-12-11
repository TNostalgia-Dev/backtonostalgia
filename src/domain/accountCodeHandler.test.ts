// Edge Function account-code (supabase/functions/_shared/accountCodeHandler.ts)
// contra una API de Auth simulada.
import { describe, expect, it, vi } from 'vitest';
import {
  ISSUED_AT_KEY,
  MAX_ATTEMPTS,
  createAccountCodeHandler,
} from '../../supabase/functions/_shared/accountCodeHandler.ts';

const URL = 'http://supabase.test';
const SECRET = 'sb_secret_prueba';
const NOW = Date.parse('2026-12-11T12:00:00.000Z');

interface Call {
  method: string;
  url: string;
  headers: Headers;
  body: unknown;
}

function authServer(options: {
  user?: { id: string; app_metadata?: Record<string, unknown> } | null;
  update?: (call: Call) => { status: number; body: unknown };
}) {
  const calls: Call[] = [];
  const fetch = vi.fn((input: RequestInfo | globalThis.URL, init?: RequestInit) => {
    const call: Call = {
      method: init?.method ?? 'GET',
      url: input instanceof Request ? input.url : input.toString(),
      headers: new Headers(init?.headers),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
    };
    calls.push(call);
    const reply = (status: number, body: unknown) =>
      Promise.resolve(new Response(JSON.stringify(body), { status }));
    if (call.method === 'GET' && call.url === `${URL}/auth/v1/user`) {
      return options.user === null || options.user === undefined
        ? reply(401, { error_code: 'bad_jwt', msg: 'invalid JWT' })
        : reply(200, options.user);
    }
    if (call.method === 'PUT' && call.url.startsWith(`${URL}/auth/v1/admin/users/`)) {
      const { status, body } = options.update?.(call) ?? { status: 200, body: { id: 'u1' } };
      return reply(status, body);
    }
    return reply(404, { msg: 'ruta no simulada' });
  });
  return { fetch, calls };
}

const CODES = ['K3P7QX2M9ABCDEFG', 'A1B2C3D4E5F6G7H8', 'Z9Y8X7W6V5T4S3R2', '0123456789ABCDEF'];

function handler(server: ReturnType<typeof authServer>, log = vi.fn()) {
  let next = 0;
  return createAccountCodeHandler({
    supabaseUrl: `${URL}/`,
    secretKey: SECRET,
    fetch: server.fetch,
    now: () => NOW,
    generate: () => CODES[next++ % CODES.length] ?? '',
    log,
  });
}

const post = (token?: string) =>
  new Request('http://functions.test/account-code', {
    method: 'POST',
    headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
  });

describe('account-code', () => {
  it('pone el email sintético y la contraseña del código a la cuenta de la sesión', async () => {
    const server = authServer({
      user: { id: 'jugador-1', app_metadata: { provider: 'anonymous' } },
    });
    const response = await handler(server)(post('jwt-del-jugador'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ code: 'K3P7-QX2M-9ABC-DEFG' });

    const [getUser, update] = server.calls;
    expect(getUser?.headers.get('Authorization')).toBe('Bearer jwt-del-jugador');
    expect(getUser?.headers.get('apikey')).toBe(SECRET);
    expect(update?.url).toBe(`${URL}/auth/v1/admin/users/jugador-1`);
    expect(update?.headers.get('Authorization')).toBe(`Bearer ${SECRET}`);
    expect(update?.headers.get('apikey')).toBe(SECRET);
    expect(update?.body).toEqual({
      email: 'k3p7qx@cuentas.backtonostalgia.invalid',
      email_confirm: true,
      password: '2M9ABCDEFG',
      app_metadata: { [ISSUED_AT_KEY]: new Date(NOW).toISOString() },
    });
  });

  it('sin sesión o con un token que no es de una sesión responde 401 sin tocar ninguna cuenta', async () => {
    const server = authServer({ user: null });
    expect((await handler(server)(post())).status).toBe(401);
    expect((await handler(server)(post('clave-publica'))).status).toBe(401);
    expect(server.calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('un segundo código antes de un minuto responde 429', async () => {
    const recent = new Date(NOW - 30_000).toISOString();
    const server = authServer({
      user: { id: 'jugador-1', app_metadata: { [ISSUED_AT_KEY]: recent } },
    });
    const response = await handler(server)(post('jwt'));
    expect(response.status).toBe(429);
    expect(server.calls.some((call) => call.method === 'PUT')).toBe(false);
  });

  it('pasado el minuto se puede generar otro', async () => {
    const old = new Date(NOW - 61_000).toISOString();
    const server = authServer({
      user: { id: 'jugador-1', app_metadata: { [ISSUED_AT_KEY]: old } },
    });
    expect((await handler(server)(post('jwt'))).status).toBe(200);
  });

  it('si el identificador ya existe, prueba con otro código', async () => {
    let tries = 0;
    const server = authServer({
      user: { id: 'jugador-1' },
      update: () =>
        tries++ === 0
          ? { status: 422, body: { code: 422, error_code: 'email_exists', msg: 'ya existe' } }
          : { status: 200, body: { id: 'jugador-1' } },
    });
    const response = await handler(server)(post('jwt'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ code: 'A1B2-C3D4-E5F6-G7H8' });
  });

  it('tras varios identificadores repetidos, o con otro error de Auth, responde 500', async () => {
    const exists = authServer({
      user: { id: 'jugador-1' },
      update: () => ({ status: 422, body: { error_code: 'email_exists' } }),
    });
    expect((await handler(exists)(post('jwt'))).status).toBe(500);
    expect(exists.calls.filter((call) => call.method === 'PUT')).toHaveLength(MAX_ATTEMPTS);

    const log = vi.fn();
    const broken = authServer({
      user: { id: 'jugador-1' },
      update: () => ({ status: 500, body: { error_code: 'unexpected_failure' } }),
    });
    expect((await handler(broken, log)(post('jwt'))).status).toBe(500);
    expect(log).toHaveBeenCalledWith('account-code: PUT admin/users', 'unexpected_failure', 500);
  });

  it('CORS: responde al preflight y rechaza otros métodos', async () => {
    const server = authServer({ user: { id: 'jugador-1' } });
    const preflight = await handler(server)(
      new Request('http://functions.test/account-code', { method: 'OPTIONS' }),
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const get = await handler(server)(new Request('http://functions.test/account-code'));
    expect(get.status).toBe(405);
    expect(server.calls).toHaveLength(0);
  });
});
