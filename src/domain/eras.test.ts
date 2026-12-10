import { describe, expect, it } from 'vitest';
import { ERAS, eraForYear, eraName } from './eras';

describe('eraForYear', () => {
  it.each([
    [2026, '2020s'],
    [2020, '2020s'],
    [2019, '2010s'],
    [1987, '1980s'],
    [1980, '1980s'],
    [1909, '1900s'],
    [1900, '1900s'],
    [1899, '1800-1899'],
    [1850, '1800-1899'],
    [1812, '1800-1899'],
    [1800, '1800-1899'],
  ])('%i → %s', (year, era) => {
    expect(eraForYear(year)).toBe(era);
  });

  it('usa el tema del siglo XIX para años anteriores al mínimo', () => {
    expect(eraForYear(1700)).toBe('1800-1899');
  });

  it('usa el tema de los 2020 para años posteriores', () => {
    expect(eraForYear(2035)).toBe('2020s');
  });

  it('cada década desde 1900 tiene su época', () => {
    const decades = Array.from({ length: 13 }, (_, i) => 1900 + i * 10);
    expect(new Set(decades.map(eraForYear)).size).toBe(13);
  });

  it('hay 14 épocas', () => {
    expect(ERAS).toHaveLength(14);
  });
});

describe('eraName', () => {
  it.each([
    ['1980s', 'Años 80'],
    ['1900s', 'Años 1900'],
    ['1910s', 'Años 10'],
    ['2010s', 'Años 2010'],
    ['1800-1899', 'Siglo XIX'],
  ] as const)('%s → %s', (era, name) => {
    expect(eraName(era)).toBe(name);
  });
});
