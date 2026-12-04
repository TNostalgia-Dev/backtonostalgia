import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import type { Database } from '../api/database.types';
import { AuthFailure, authErrorMessage, createAuthApi } from './authApi';

const URL = 'http://supabase.test';
const REDIRECT = 'http://localhost:5173/cuenta';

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
  new_email?: string;
  is_anonymous: boolean;
  app_metadata: object;
  user_metadata: object;
  created_at: string;
}

/** Servidor de Supabase Auth en memoria: lo justo para estos tests. */
function fakeServer() {
  let users = 0;
  let current: FakeUser | null = null;
  const calls: string[] = [];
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

    const failure = failures.get(route);
    if (failure !== undefined) {
      return json(failure.status, failure.body);
    }
    const body =
      typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {};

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
      case 'PUT /auth/v1/user':
        if (current === null) return json(401, { code: 'no_session', msg: 'sin sesión' });
        current = { ...current, new_email: String(body.email) };
        return json(200, current);
      case 'POST /auth/v1/otp':
        return json(200, {});
      case 'POST /rest/v1/rpc/delete_my_account':
        current = null;
        return json(204, null);
      case 'POST /auth/v1/logout':
        return json(204, null);
      default:
        return json(404, { msg: `ruta no simulada: ${route}` });
    }
  }

  const fetch = vi.fn((input: RequestInfo | globalThis.URL, init?: RequestInit) =>
    Promise.resolve(handle(input, init)),
  );

  return { fetch, calls, failures };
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
    auth: { storage, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: server.fetch },
  });
  return createAuthApi(client, REDIRECT);
}

describe('createAuthApi', () => {
  it('restorePlayer sin sesión guardada devuelve null sin crear ninguna identidad', async () => {
    const server = fakeServer();
    const storage = memoryStorage();

    expect(await load(server, storage).restorePlayer()).toBeNull();
    expect(server.calls.some((call) => call.startsWith('POST /auth/v1/signup'))).toBe(false);
    expect(server.calls).toEqual([]);
  });

  it('restorePlayer devuelve la identidad guardada', async () => {
    const server = fakeServer();
    const storage = memoryStorage();
    const created = await load(server, storage).ensurePlayer();

    expect(await load(server, storage).restorePlayer()).toEqual(created);
    expect(server.calls.filter((call) => call.startsWith('POST /auth/v1/signup'))).toHaveLength(1);
  });

  it('ensurePlayer crea una identidad anónima si no hay ninguna', async () => {
    const server = fakeServer();
    const player = await load(server, memoryStorage()).ensurePlayer();

    expect(player).toEqual({ id: 'anon-1', email: null, pendingEmail: null, isAnonymous: true });
    expect(server.calls.filter((call) => call.startsWith('POST /auth/v1/signup'))).toHaveLength(1);
  });

  it('una segunda carga reutiliza la misma identidad sin crear otra', async () => {
    const server = fakeServer();
    const storage = memoryStorage();
    const first = await load(server, storage).ensurePlayer();
    const second = await load(server, storage).ensurePlayer();

    expect(second.id).toBe(first.id);
    expect(server.calls.filter((call) => call.startsWith('POST /auth/v1/signup'))).toHaveLength(1);
  });

  it('dos llamadas a la vez crean una sola identidad', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());
    const [a, b] = await Promise.all([api.ensurePlayer(), api.ensurePlayer()]);

    expect(a.id).toBe(b.id);
    expect(server.calls.filter((call) => call.startsWith('POST /auth/v1/signup'))).toHaveLength(1);
  });

  it('vincular email sin identidad crea primero la anónima', async () => {
    const server = fakeServer();
    const after = await load(server, memoryStorage()).linkEmail('ana@example.com');

    expect(after).toMatchObject({ id: 'anon-1', pendingEmail: 'ana@example.com' });
    expect(server.calls.filter((call) => call.startsWith('POST /auth/v1/signup'))).toHaveLength(1);
  });

  it('vincular email conserva el id y deja el email pendiente de confirmar', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());
    const before = await api.ensurePlayer();
    const after = await api.linkEmail('ana@example.com');

    expect(after).toMatchObject({ id: before.id, email: null, pendingEmail: 'ana@example.com' });
    expect(server.calls).toContain(`PUT /auth/v1/user?redirect_to=${encodeURIComponent(REDIRECT)}`);
  });

  it('entrar desde otro dispositivo no crea usuarios nuevos', async () => {
    const server = fakeServer();
    const api = load(server, memoryStorage());
    await api.signInWithEmail('ana@example.com');

    const otpCall = server.fetch.mock.calls.find(([input]) =>
      urlOf(input).includes('/auth/v1/otp'),
    );
    const sent = otpCall?.[1]?.body;
    const body = JSON.parse(typeof sent === 'string' ? sent : '{}') as {
      email: string;
      create_user: boolean;
    };
    expect(body).toMatchObject({ email: 'ana@example.com', create_user: false });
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
    expect(server.calls.filter((call) => call.startsWith('POST /auth/v1/signup'))).toHaveLength(1);
    expect(await load(server, storage).restorePlayer()).toBeNull();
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

  it('traduce los errores del servidor', async () => {
    const server = fakeServer();
    server.failures.set('POST /auth/v1/signup', {
      status: 429,
      body: { error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' },
    });
    await expect(load(server, memoryStorage()).ensurePlayer()).rejects.toThrow(
      'Has hecho demasiados intentos. Espera un poco y vuelve a probar.',
    );

    server.failures.set('POST /auth/v1/otp', {
      status: 422,
      body: { error_code: 'otp_disabled', msg: 'Signups not allowed for otp' },
    });
    await expect(
      load(server, memoryStorage()).signInWithEmail('nadie@example.com'),
    ).rejects.toThrow(/No hay ninguna cuenta con ese email/);

    server.failures.delete('POST /auth/v1/signup');
    server.failures.set('PUT /auth/v1/user', {
      status: 422,
      body: { error_code: 'email_exists', msg: 'exists' },
    });
    const api = load(server, memoryStorage());
    await api.ensurePlayer();
    await expect(api.linkEmail('ana@example.com')).rejects.toThrow(/ya está vinculado/);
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
    [{ code: 'over_email_send_rate_limit', message: '' }, 'demasiados intentos'],
    [{ code: 'user_not_found', message: '' }, 'No hay ninguna cuenta'],
    [{ message: 'Signups not allowed for otp' }, 'No hay ninguna cuenta'],
    [{ code: 'email_exists', message: '' }, 'ya está vinculado'],
    [{ code: 'email_address_not_authorized', message: '' }, 'aún no está disponible'],
    [{ code: 'email_address_invalid', message: '' }, 'no es válido'],
    [{ code: 'validation_failed', message: '' }, 'no es válido'],
    [{ message: 'otra cosa' }, 'No se ha podido completar'],
  ] as const)('%o → %s', (error, expected) => {
    expect(authErrorMessage(error as Parameters<typeof authErrorMessage>[0])).toContain(expected);
  });
});
