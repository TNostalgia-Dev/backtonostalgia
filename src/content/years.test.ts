import { describe, expect, it } from 'vitest';
import { MIN_YEAR } from '../domain/yearTravel';
import { CATEGORIES, curiositiesFor, LAST_YEAR } from './years';
import years from './years.json';

const ALL_YEARS = Array.from({ length: LAST_YEAR - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);

describe('years.json', () => {
  it('no falta ningún año entre 1850 y 2026', () => {
    const missing = ALL_YEARS.filter((year) => !(String(year) in years));
    expect(missing).toEqual([]);
  });

  it('no tiene años fuera del rango', () => {
    const extra = Object.keys(years).filter((year) => !ALL_YEARS.includes(Number(year)));
    expect(extra).toEqual([]);
  });

  it.each(ALL_YEARS)('%i tiene entre 1 y 3 curiosidades con texto, categoría y fuente', (year) => {
    const list = curiositiesFor(year);
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list.length).toBeLessThanOrEqual(3);
    for (const curiosity of list) {
      expect(curiosity.text.trim()).not.toBe('');
      expect(CATEGORIES).toContain(curiosity.category);
      expect(curiosity.source).toMatch(/^https:\/\//);
    }
  });
});

describe('curiositiesFor', () => {
  it('devuelve las curiosidades del año', () => {
    expect(curiositiesFor(1992)[0]?.text).toContain('Barcelona');
  });

  it('usa el año mínimo para años anteriores', () => {
    expect(curiositiesFor(1700)).toEqual(curiositiesFor(MIN_YEAR));
  });

  it('usa el último año para años posteriores', () => {
    expect(curiositiesFor(2100)).toEqual(curiositiesFor(LAST_YEAR));
  });
});
