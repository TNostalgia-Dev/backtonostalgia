import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import type { Database } from '../api/database.types';
import { AuthFailure, authErrorMessage, createAuthApi } from './authApi';

const URL = 'http://supabase.test';
const STORAGE_KEY = 'sb-supabase-auth-token';
const CODE = 'K3P7-QX2M-9ABC-DEFG';
const CODE_EMAIL = 'k3p7qx@cuentas.backtonostalgia.invalid';
const CODE_PASSWORD = '2M9ABCDEFG';

function urlOf(input: RequestInfo | globalThis.URL): string {
  if (typeof input === 'string') return input;
  return input instanceof Request ? input.url : input.href;
}

function base64url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

interface FakeUser {
  id: string;
  aud: string;
  role: string;
  email: string;
  is_anonymous: boolean;
  app_metadata: object;
  user_metadata: object;
  created_at: string;
}

/**
 * Servidor de Supabase Auth y de la Edge Function account-code en memoria: lo
 * justo para estos tests. La función siempre da el código CODE.
 */
function fakeServer() {
  let users = 0;
  let current: FakeUser | null = null;
  let deleted = false;
  /** Cuentas con código, por email sintético. */
  const accounts = new Map<string, { password: string; user: FakeUser }>();
  const calls: string[] = [];
  const bodies: Record<string, unknown>[] = [];
  const failures = new Map<string, { status: number; body: object }>();

  function session(user: FakeUser) {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    return {
      access_token: `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ sub: user.id, exp, role: 'authenticated' })}.firma`,
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: exp,
      refresh_token: `refresh-${user.id}`,
      user,
    };
  }

  function handle(input: RequestInfo | globalThis.URL, init?: RequestInit): Response {
    const url = new globalThis.URL(urlOf(input));
    const method = init?.method ?? 'GET';
    const route = `${method} ${url.pathname}`;
    calls.push(`${route}${url.search}`);
    const json = (status: number, body: object | null) =>
      new Response(body === null ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });

    const body =
      typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    bodies.push(body);
    const failure = failures.get(route);
    if (failure !== undefined) {
      return json(failure.status, failure.body);
    }

    switch (route) {
      case 'POST /auth/v1/signup': {
        users += 1;
        current = {
          id: `anon-${String(users)}`,
          aud: 'authenticated',
          role: 'authenticated',
          email: '',
          is_anonymous: true,
          app_metadata: {},
          user_metadata: {},
          created_at: new Date().toISOString(),
        };
        return json(200, session(current));
      }
      case 'POST /functions/v1/account-code': {
        if (current === null) return json(401, { error: 'unauthorized' });
        current = { ...current, email: CODE_EMAIL, is_anonymous: false };
        accounts.set(CODE_EMAIL, { password: CODE_PASSWORD, user: current });
        return json(200, { code: CODE });
      }
      case 'POST /auth/v1/token': {
        const account = accounts.get(String(body.email));
        if (account === undefined || account.password !== body.password) {
          return json(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
        }
        current = account.user;
        return json(200, session(current));
      }
      case 'POST /rest/v1/rpc/delete_my_account':
        current = null;
        deleted = true;
        return json(204, null);
      case 'POST /auth/v1/logout':
        // Como Auth: cerrar la sesión de un usuario borrado da 403.
        return deleted
          ? json(403, { error_code: 'user_not_found', msg: 'User not found' })
          : json(204, null);
      default:
        return json(404, { msg: `ruta no simulada: ${route}` });
    }
  }

  const fetch = vi.fn((input: RequestInfo | globalThis.URL, init?: RequestInit) =>
    Promise.resolve(handle(input, init)),
  );

  return { fetch, calls, bodies, failures };
}

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

/** Una "carga" de la app: un cliente nuevo sobre el mismo almacenamiento. */
function load(server: ReturnType<typeof fakeServer>, storage: ReturnType<typeof memoryStorage>) {
  const client = createClient<Database>(URL, 'clave-publica', {
    auth: {
      storage,
      storageKey: STORAGE_KEY,
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: server.fetch },
  });
  return createAuthApi(client, () => {
    storage.removeItem(STORAGE_KEY);
  });
}

const signups = (server: ReturnType<typeof fakeServer>) =>
  server.calls.filter((call) => call.startsWith('POST /auth/v1/signup'));

describe('createAuthApi', () => {
  it('restorePlayer sin sesión guardada devuelve null sin crear ninguna identidad', async () => {
    const server = fakeServer();

    expect(await load(server, memoryStorage()).restorePlayer()).toBeNull();
    expect(server.calls).toEqual([]);
  });

  it('restorePlayer devuelve la identidad guardada', async () => {
    const server = fakeServer();
    const storage = memoryStorage();
    const created = await load(server, storage).ensurePlayer();

    expect(await load(server, storage).restorePlayer()).toEqual(created);
    expect(signups(server)).toHaveLength(1);
  });

  it('ensurePlayer crea una identidad anónima si no hay ninguna', async () => {
    const server = fakeServer();
    const player = await load(server, memoryStorage()).ensurePlayer();

    expect(player).toEqual({ id: 'anon-1', hasCode: false });
    expect(signups(server)).toHaveLength(1);
  });

  it('una segunda carga reutiliza la misma identidad sin crear otra', async () => {
    const server = fakeServer();
    const storage = memoryStorage();
    const first = await load(server, storage).ensurePlayer();
    const second = await load(server, storage).ensurePlayer();

    expect(second.id).toBe(first.id);
    expect(signups(server)).toHaveLength(1);
  });

  it('dos llamadas a la vez crean una sola identidad', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());
    const [a, b] = await Promise.all([api.ensurePlayer(), api.ensurePlayer()]);

    expect(a.id).toBe(b.id);
    expect(signups(server)).toHaveLength(1);
  });

  it('crear el código conserva la identidad y vuelve a entrar con él', async () => {
    const server = fakeServer();
    const storage = memoryStorage();
    const api = load(server, storage);
    const before = await api.ensurePlayer();

    const created = await api.createAccountCode();

    expect(created).toEqual({ code: CODE, player: { id: before.id, hasCode: true } });
    expect(server.calls).toContain('POST /functions/v1/account-code');
    expect(server.calls).toContain('POST /auth/v1/token?grant_type=password');
    expect(await load(server, storage).restorePlayer()).toEqual({ id: before.id, hasCode: true });
  });

  it('si no puede volver a entrar, devuelve el código sin jugador', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());
    await api.ensurePlayer();
    server.failures.set('POST /auth/v1/token', { status: 503, body: { msg: 'sin servicio' } });

    expect(await api.createAccountCode()).toEqual({ code: CODE, player: null });
  });

  it('traduce los errores de la función', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());
    await api.ensurePlayer();

    server.failures.set('POST /functions/v1/account-code', {
      status: 429,
      body: { error: 'too_many_requests' },
    });
    await expect(api.createAccountCode()).rejects.toThrow(
      'Has hecho demasiados intentos. Espera un poco y vuelve a probar.',
    );

    server.failures.set('POST /functions/v1/account-code', {
      status: 500,
      body: { error: 'internal_error' },
    });
    await expect(api.createAccountCode()).rejects.toThrow(
      'No se ha podido completar. Inténtalo de nuevo.',
    );
  });

  it('entrar con el código en otro dispositivo da la misma cuenta, aunque se escriba distinto', async () => {
    const server = fakeServer();
    const first = load(server, memoryStorage());
    const owner = await first.ensurePlayer();
    await first.createAccountCode();

    const other = load(server, memoryStorage());
    const player = await other.signInWithCode('  k3p7 qx2m 9abc defg ');

    expect(player).toEqual({ id: owner.id, hasCode: true });
    expect(server.bodies.at(-1)).toMatchObject({ email: CODE_EMAIL, password: CODE_PASSWORD });
    expect(signups(server)).toHaveLength(1);
  });

  it('un código mal formado se rechaza sin llamar al servidor', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());

    await expect(api.signInWithCode('K3P7-QX2M')).rejects.toThrow('Ese código no es válido.');
    expect(server.calls).toEqual([]);
  });

  it('un código que no existe se rechaza', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());

    await expect(api.signInWithCode('0000-0000-0000-0000')).rejects.toThrow(
      'Ese código no es válido.',
    );
    expect(await api.restorePlayer()).toBeNull();
  });

  it('borrar la cuenta cierra la sesión sin crear otra identidad', async () => {
    const server = fakeServer();
    const storage = memoryStorage();
    const api = load(server, storage);
    await api.ensurePlayer();
    await api.deleteAccount();

    expect(
      server.calls.some((call) => call.startsWith('POST /rest/v1/rpc/delete_my_account')),
    ).toBe(true);
    expect(signups(server)).toHaveLength(1);
    expect(await load(server, storage).restorePlayer()).toBeNull();
  });

  it('borrar la cuenta no pide /logout, que Auth rechaza para un usuario borrado', async () => {
    const server = fakeServer();
    const storage = memoryStorage();
    const api = load(server, storage);
    const listener = vi.fn();
    api.onPlayerChange(listener);
    await api.ensurePlayer();
    listener.mockClear();

    await api.deleteAccount();

    expect(server.calls.some((call) => call.startsWith('POST /auth/v1/logout'))).toBe(false);
    expect(await api.restorePlayer()).toBeNull();
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    // La app se entera del cierre como antes.
    await vi.waitFor(() => {
      expect(listener).toHaveBeenCalledWith(null);
    });
  });

  it('si no se puede borrar, no cierra la sesión', async () => {
    const server = fakeServer();
    server.failures.set('POST /rest/v1/rpc/delete_my_account', {
      status: 500,
      body: { message: 'error' },
    });
    const api = load(server, memoryStorage());
    await api.ensurePlayer();

    await expect(api.deleteAccount()).rejects.toThrow(AuthFailure);
    expect(server.calls.some((call) => call.startsWith('POST /auth/v1/logout'))).toBe(false);
  });

  it('traduce los errores al crear la identidad', async () => {
    const server = fakeServer();
    server.failures.set('POST /auth/v1/signup', {
      status: 429,
      body: { error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' },
    });
    await expect(load(server, memoryStorage()).ensurePlayer()).rejects.toThrow(
      'Has hecho demasiados intentos. Espera un poco y vuelve a probar.',
    );
  });

  it('avisa de los cambios de sesión y deja de avisar al cancelar', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());
    const listener = vi.fn();
    const unsubscribe = api.onPlayerChange(listener);
    await api.ensurePlayer();
    await vi.waitFor(() => {
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({ id: 'anon-1' }));
    });

    unsubscribe();
    listener.mockClear();
    await api.deleteAccount();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('authErrorMessage', () => {
  it.each([
    [{ status: 429, message: '' }, 'demasiados intentos'],
    [{ code: 'over_request_rate_limit', message: '' }, 'demasiados intentos'],
    [{ code: 'too_many_requests', message: '' }, 'demasiados intentos'],
    [{ code: 'invalid_credentials', message: '' }, 'Ese código no es válido.'],
    [{ message: 'otra cosa' }, 'No se ha podido completar'],
  ] as const)('%o → %s', (error, expected) => {
    expect(authErrorMessage(error as Parameters<typeof authErrorMessage>[0])).toContain(expected);
  });
});
