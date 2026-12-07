import { describe, expect, it } from 'vitest';
import { appHeaders, cspDirectives } from './security-headers.ts';

const SUPABASE_DEV = 'https://smoujflatfseziqygvex.supabase.co';
const SUPABASE_PROD = 'https://rpgbezszwcavivasyhui.supabase.co';

describe('cabeceras de seguridad de vercel.json', () => {
  const headers = appHeaders();

  it.each([
    ['X-Content-Type-Options', 'nosniff'],
    ['Referrer-Policy', 'strict-origin-when-cross-origin'],
    ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()'],
    ['Cross-Origin-Opener-Policy', 'same-origin'],
  ])('%s: %s', (name, value) => {
    expect(headers[name]).toBe(value);
  });

  it('tiene una Content-Security-Policy que solo permite el propio dominio', () => {
    const csp = cspDirectives(headers['Content-Security-Policy'] ?? '');
    expect(csp.get('default-src')).toEqual(["'self'"]);
    expect(csp.get('script-src')).toEqual(["'self'"]);
    expect(csp.get('style-src')).toEqual(["'self'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
  });

  it("impide que otras webs la muestren en un marco (frame-ancestors 'none')", () => {
    const csp = cspDirectives(headers['Content-Security-Policy'] ?? '');
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
  });

  it('deja conectar con los proyectos de Supabase de dev y de producción', () => {
    const csp = cspDirectives(headers['Content-Security-Policy'] ?? '');
    expect(csp.get('connect-src')).toEqual(["'self'", SUPABASE_DEV, SUPABASE_PROD]);
  });

  it('solo carga imágenes propias y de los buckets de Supabase de dev y de producción', () => {
    const csp = cspDirectives(headers['Content-Security-Policy'] ?? '');
    expect(csp.get('img-src')).toEqual(["'self'", 'data:', SUPABASE_DEV, SUPABASE_PROD]);
  });
});

describe('cspDirectives', () => {
  it('separa directivas y fuentes ignorando espacios y el ; final', () => {
    expect(cspDirectives(" default-src 'self' ;  img-src 'self' data:; ")).toEqual(
      new Map([
        ['default-src', ["'self'"]],
        ['img-src', ["'self'", 'data:']],
      ]),
    );
  });
});
