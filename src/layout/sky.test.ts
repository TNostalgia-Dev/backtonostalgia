import { describe, expect, it } from 'vitest';
import {
  advance,
  makeStar,
  MAX_STARS,
  project,
  starCount,
  trailDepth,
  trailWidth,
  twinkle,
} from './sky';

const star = { x: 0.5, y: -0.5 };

describe('starfield', () => {
  it('limita las estrellas por superficie', () => {
    expect(starCount(360, 640)).toBe(26);
    expect(starCount(2560, 1440)).toBe(MAX_STARS);
  });

  it('las estrellas nacen sobre el horizonte', () => {
    for (let i = 0; i < 50; i++) {
      expect(makeStar().y).toBeLessThanOrEqual(0);
    }
  });

  it('proyecta desde el punto de fuga: más cerca, más lejos del centro', () => {
    const far = project(star, 1, 100, 100, 400);
    const near = project(star, 0.5, 100, 100, 400);
    expect(far).toEqual({ x: 150, y: 50 });
    expect(near).toEqual({ x: 200, y: 0 });
  });

  it('en crucero no hay estela ni movimiento', () => {
    expect(trailDepth(0.6, 0)).toBe(0.6);
    expect(advance(0.6, 16, 0)).toBe(0.6);
  });

  it('la estela crece con warp', () => {
    const half = trailDepth(0.5, 0.5) - 0.5;
    const full = trailDepth(0.5, 1) - 0.5;
    expect(half).toBeGreaterThan(0);
    expect(full).toBeGreaterThan(half);
  });

  it('con warp la estrella se acerca y, al pasar, vuelve al fondo', () => {
    expect(advance(0.6, 100, 1)).toBeLessThan(0.6);
    expect(advance(0.1, 100, 1)).toBeGreaterThan(0.5);
  });

  it('las del túnel nacen bajo el horizonte', () => {
    for (let i = 0; i < 50; i++) {
      expect(makeStar(Math.random, true).y).toBeGreaterThanOrEqual(0);
    }
  });

  it('cada estrella tiene su velocidad y su estela, y algunas se quedan en punto', () => {
    const stars = Array.from({ length: 400 }, () => makeStar());
    const speeds = stars.map((s) => s.speed);
    expect(Math.max(...speeds) / Math.min(...speeds)).toBeGreaterThan(2);
    expect(stars.some((s) => s.dot)).toBe(true);
    expect(stars.some((s) => !s.dot)).toBe(true);
    // Una más rápida avanza más y deja una estela más larga.
    expect(advance(0.6, 100, 1, 1.5)).toBeLessThan(advance(0.6, 100, 1, 0.7));
    expect(trailDepth(0.5, 1, 1.5)).toBeGreaterThan(trailDepth(0.5, 1, 0.5));
  });

  it('las estelas son finas', () => {
    expect(trailWidth({ size: 1.8 }, 0.1)).toBeLessThan(1.4);
  });

  it('titila entre 0.2 y 1', () => {
    const values = Array.from({ length: 40 }, (_, i) =>
      twinkle({ period: 4000, phase: 0 }, i * 100),
    );
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0.2 - 1e-9);
    expect(Math.max(...values)).toBeLessThanOrEqual(1 + 1e-9);
  });
});
