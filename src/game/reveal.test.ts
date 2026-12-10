import { describe, expect, it } from 'vitest';
import { TIERS, type Tier } from '../domain/tiers';
import {
  BEST_PAUSE_MS,
  INTRO_MS,
  RETIRE_STAR_MS,
  retireMs,
  retireStep,
  revealSchedule,
  starLayout,
} from './reveal';
import type { RevealedAnswer } from './types';

const POINTS: Record<Tier, number> = { siempre: 1, ayer: 2, retro: 3, vintage: 5, reliquia: 10 };
const answer = (label: string, tier: Tier): RevealedAnswer => ({
  label,
  tier,
  points: POINTS[tier],
});
const many = (n: number) =>
  Array.from({ length: n }, (_, i) => answer(`R${String(i)}`, TIERS[i % 4] ?? 'siempre'));

describe('revealSchedule', () => {
  it('de menos a más puntos; a igualdad, en el orden en que se dieron', () => {
    const { stars } = revealSchedule([
      answer('Peseta', 'reliquia'),
      answer('Pizza', 'siempre'),
      answer('Walkman', 'retro'),
      answer('Pan', 'siempre'),
    ]);
    expect(stars.map((s) => s.answer.label)).toEqual(['Pizza', 'Pan', 'Walkman', 'Peseta']);
    expect(stars.map((s) => s.best)).toEqual([false, false, false, true]);
    // La primera, tras la entrada (el escenario se despeja).
    expect(stars[0]?.at).toBe(INTRO_MS);
  });

  it('pausa antes de la mejor y titular después', () => {
    const { stars, headlineAt } = revealSchedule([
      answer('Pizza', 'siempre'),
      answer('Walkman', 'retro'),
      answer('Peseta', 'reliquia'),
    ]);
    const [a, b, best] = stars.map((s) => s.at) as [number, number, number];
    expect(b - a).toBe(250);
    expect(best - b).toBe(250 + BEST_PAUSE_MS);
    expect(headlineAt).toBeGreaterThan(best);
  });

  it.each([1, 15, 50])('con %i respuestas todo acaba antes de 6 s', (n) => {
    const { stars, headlineAt } = revealSchedule(many(n));
    expect(stars).toHaveLength(n);
    expect(Math.max(...stars.map((s) => s.at))).toBeLessThan(6000);
    expect(headlineAt).toBeLessThan(6000);
  });

  it('sin respuestas, solo el titular', () => {
    expect(revealSchedule([]).stars).toEqual([]);
  });
});

describe('starLayout', () => {
  it('con la misma semilla, las mismas posiciones', () => {
    expect(starLayout(7, 42)).toEqual(starLayout(7, 42));
    expect(starLayout(7, 42)).not.toEqual(starLayout(7, 43));
  });

  it.each([1, 15, 50])('con %i respuestas: una por celda y dentro del cielo', (n) => {
    const spots = starLayout(n, 3);
    expect(spots).toHaveLength(n);
    expect(new Set(spots.map((s) => s.cell)).size).toBe(n);
    // Dentro de la capa del cielo, que acaba encima del titular, sin tocar sus bordes.
    for (const { x, y } of spots) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(100);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(100);
    }
  });

  it('respeta el máximo de columnas del móvil', () => {
    const spots = starLayout(15, 3, 3);
    // Con 3 columnas, cada estrella cae en el tercio de su celda.
    expect(new Set(spots.map((s) => Math.floor(s.x / (100 / 3)))).size).toBeLessThanOrEqual(3);
  });
});

describe('retirada antes del salto', () => {
  it('de una en una y en poco más de un segundo, sean cuantas sean', () => {
    expect(retireMs(0)).toBe(0);
    expect(retireMs(1)).toBe(RETIRE_STAR_MS);
    expect(retireStep(3)).toBe(80);
    for (const n of [5, 15, 50]) expect(retireMs(n)).toBeLessThanOrEqual(1200);
  });
});
