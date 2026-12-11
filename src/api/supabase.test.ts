import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('getSupabase', () => {
  it('falla con un mensaje claro si faltan las variables de entorno', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    const { getSupabase } = await import('./supabase');
    expect(() => getSupabase()).toThrow('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY');
  });

  it('crea un único cliente', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://supabase.test');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'clave-publica');
    const { getSupabase } = await import('./supabase');
    expect(getSupabase()).toBe(getSupabase());
  });

  it('guarda la sesión con la misma clave que supabase-js por defecto', async () => {
    const { createClient } = await import('@supabase/supabase-js');
    const { sessionStorageKey } = await import('./supabase');
    for (const url of [
      'https://smoujflatfseziqygvex.supabase.co',
      'http://127.0.0.1:54321',
      'http://supabase.test',
    ]) {
      const byDefault = createClient(url, 'clave-publica', {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      expect(sessionStorageKey(url)).toBe(
        (byDefault.auth as unknown as { storageKey: string }).storageKey,
      );
    }
  });

  it('forgetStoredSession borra solo la sesión guardada', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://abc.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'clave-publica');
    const { forgetStoredSession, getSupabase } = await import('./supabase');
    getSupabase();
    localStorage.setItem('sb-abc-auth-token', '{}');
    localStorage.setItem('otra-cosa', 'x');
    forgetStoredSession();
    expect(localStorage.getItem('sb-abc-auth-token')).toBeNull();
    expect(localStorage.getItem('otra-cosa')).toBe('x');
    localStorage.removeItem('otra-cosa');
  });

  it('usa el flujo PKCE, sin tokens en la URL', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://supabase.test');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'clave-publica');
    const { getSupabase } = await import('./supabase');
    expect((getSupabase().auth as unknown as { flowType: string }).flowType).toBe('pkce');
  });
});
