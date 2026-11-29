import { describe, expect, it } from 'vitest';
import {
  ARROW_INDEX,
  ATTEMPTS,
  BURSTS,
  FUSE_BURST,
  FUSE_GRACE_MS,
  IGNITE,
  NEON_PIECES,
  NOSTALGIA_START,
  OFF_OPACITY,
  TO_INDEX,
  countFlashes,
  nextDelay,
  patternDuration,
  planBurst,
  toKeyframes,
} from './neonFlicker';

/** Azar que devuelve los valores dados, en orden. */
function sequence(...values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
}

const AFTER_GRACE = FUSE_GRACE_MS + 1;
const G = NOSTALGIA_START + 6;

describe('piezas del letrero', () => {
  it('son las letras de BACK y NOSTALGIA, la flecha y TO; solo las letras se funden', () => {
    expect(NEON_PIECES.map((piece) => piece.label).join('')).toBe('BacktoNostalgia');
    expect(NEON_PIECES).toHaveLength(15);
    expect(NEON_PIECES[ARROW_INDEX]?.fusible).toBe(false);
    expect(NEON_PIECES[TO_INDEX]?.fusible).toBe(false);
    expect(NEON_PIECES[G]).toEqual({ label: 'g', fusible: true });
    expect(NEON_PIECES.filter((piece) => piece.fusible)).toHaveLength(13);
  });
});

describe('nextDelay', () => {
  it('espera entre 4 y 15 s', () => {
    expect(nextDelay(() => 0)).toBe(4000);
    expect(nextDelay(() => 0.999_999)).toBeCloseTo(15_000, -1);
  });
});

describe('planBurst', () => {
  it('con azar bajo y pasada la gracia, funde la letra elegida', () => {
    const plan = planBurst(sequence(G / 15, 0), { elapsedMs: AFTER_GRACE, fusedIndex: null });
    expect(plan).toEqual({ piece: G, fuses: true, pattern: FUSE_BURST });
  });

  it('con azar alto no funde', () => {
    const plan = planBurst(sequence(G / 15, 0.5, 0), { elapsedMs: AFTER_GRACE, fusedIndex: null });
    expect(plan.fuses).toBe(false);
    expect(BURSTS).toContain(plan.pattern);
  });

  it('nunca funde antes de 30 s', () => {
    const plan = planBurst(() => 0, { elapsedMs: FUSE_GRACE_MS - 1, fusedIndex: null });
    expect(plan.fuses).toBe(false);
  });

  it('nunca funde si ya hay una fundida', () => {
    const plan = planBurst(() => 0, { elapsedMs: AFTER_GRACE, fusedIndex: G });
    expect(plan.fuses).toBe(false);
  });

  it('la flecha y TO nunca se funden', () => {
    for (const piece of [ARROW_INDEX, TO_INDEX]) {
      const plan = planBurst(sequence(piece / 15, 0), { elapsedMs: AFTER_GRACE, fusedIndex: null });
      expect(plan.piece).toBe(piece);
      expect(plan.fuses).toBe(false);
    }
  });

  it('nunca elige la pieza fundida', () => {
    for (let step = 0; step < 100; step++) {
      const plan = planBurst(() => step / 100, { elapsedMs: AFTER_GRACE, fusedIndex: 0 });
      expect(plan.piece).not.toBe(0);
    }
  });
});

describe('patrones', () => {
  it('ninguna ráfaga supera 3 destellos por segundo', () => {
    for (const pattern of [...BURSTS, FUSE_BURST, ...ATTEMPTS, IGNITE]) {
      expect(patternDuration(pattern)).toBeLessThanOrEqual(1000);
      expect(countFlashes(pattern)).toBeLessThanOrEqual(3);
    }
  });

  it('las ráfagas acaban encendidas y el fundido apagado', () => {
    for (const pattern of BURSTS) expect(pattern.at(-1)?.[0]).toBe(true);
    expect(FUSE_BURST.at(-1)?.[0]).toBe(false);
  });

  it('los intentos acaban apagados, el segundo más largo, y el encendido acaba encendido', () => {
    const [first, second] = ATTEMPTS;
    expect(first.at(-1)?.[0]).toBe(false);
    expect(second.at(-1)?.[0]).toBe(false);
    expect(patternDuration(second)).toBeGreaterThan(patternDuration(first));
    expect(IGNITE.at(-1)?.[0]).toBe(true);
  });

  it('los fotogramas saltan de opacidad sin fundidos, de 0 a 1', () => {
    const frames = toKeyframes([
      [true, 50],
      [false, 50],
    ]);
    expect(frames).toEqual([
      { opacity: 1, offset: 0 },
      { opacity: 1, offset: 0.5 },
      { opacity: OFF_OPACITY, offset: 0.5 },
      { opacity: OFF_OPACITY, offset: 1 },
    ]);
  });
});
