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

  it('usa el flujo PKCE para los enlaces de email', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://supabase.test');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'clave-publica');
    const { getSupabase } = await import('./supabase');
    expect((getSupabase().auth as unknown as { flowType: string }).flowType).toBe('pkce');
  });
});
