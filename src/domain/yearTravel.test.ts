import { describe, expect, it } from 'vitest';
import { MIN_YEAR, travelInTime } from './yearTravel';

describe('travelInTime', () => {
  it('resta 1 año por punto', () => {
    expect(travelInTime(2026, 45)).toEqual({ year: 1981, yearsBack: 45, reachedLimit: false });
  });

  it('se queda en el año actual con 0 puntos', () => {
    expect(travelInTime(2026, 0).year).toBe(2026);
  });

  it('el año mínimo es 1800 (igual que private.min_year() en SQL)', () => {
    expect(MIN_YEAR).toBe(1800);
  });

  it('no baja de MIN_YEAR pero conserva los años reales', () => {
    expect(travelInTime(2026, 250)).toEqual({ year: 1800, yearsBack: 250, reachedLimit: true });
  });

  it('200 puntos en 2026 llevan a 1826 sin tocar el límite', () => {
    expect(travelInTime(2026, 200)).toEqual({ year: 1826, yearsBack: 200, reachedLimit: false });
  });

  it('justo en el límite no cuenta como superado', () => {
    expect(travelInTime(2026, 2026 - MIN_YEAR).reachedLimit).toBe(false);
  });

  it.each([-1, 1.5, Number.NaN])('rechaza la puntuación %s', (points) => {
    expect(() => travelInTime(2026, points)).toThrow(RangeError);
  });
});
