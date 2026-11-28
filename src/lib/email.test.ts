import { describe, expect, it } from 'vitest';
import { looksLikeEmail } from './email';

describe('looksLikeEmail', () => {
  it.each(['ana@example.com', 'ana.garcia+juego@correo.es', 'a@b.co'])('acepta %s', (email) => {
    expect(looksLikeEmail(email)).toBe(true);
  });

  it.each([
    '',
    'ana',
    'ana@',
    '@example.com',
    'ana@example',
    'ana@.com',
    'ana@example.',
    'ana@@example.com',
    'a@b@c.com',
    'ana garcia@example.com',
  ])('rechaza %j', (email) => {
    expect(looksLikeEmail(email)).toBe(false);
  });

  it('responde rápido con entradas largas y maliciosas', () => {
    const start = performance.now();
    looksLikeEmail(`${'a'.repeat(50_000)}@${'b.'.repeat(50_000)}`);
    expect(performance.now() - start).toBeLessThan(100);
  });
});
