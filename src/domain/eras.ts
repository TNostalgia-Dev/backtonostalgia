import { MIN_YEAR } from './yearTravel';

/**
 * Épocas con tema propio (spec time-travel-results): una por década desde 1900
 * y una común para el siglo XIX (1800-1899). Ordenadas de la más reciente a la más antigua.
 */
export const ERAS = [
  '2020s',
  '2010s',
  '2000s',
  '1990s',
  '1980s',
  '1970s',
  '1960s',
  '1950s',
  '1940s',
  '1930s',
  '1920s',
  '1910s',
  '1900s',
  '1800-1899',
] as const;

export type Era = (typeof ERAS)[number];

const NEWEST_DECADE = 2020;

/** Época de un año. Los años anteriores a 1900 comparten tema, y los posteriores a 2029 usan el de los 2020. */
export function eraForYear(year: number): Era {
  const clamped = Math.max(MIN_YEAR, Math.trunc(year));
  if (clamped < 1900) {
    return '1800-1899';
  }
  const decade = Math.min(NEWEST_DECADE, Math.floor(clamped / 10) * 10);
  return `${String(decade)}s` as Era;
}

/** Nombre de una época para mostrar al jugador ("Años 80", "Siglo XIX"). */
export function eraName(era: Era): string {
  if (era === '1800-1899') {
    return 'Siglo XIX';
  }
  const decade = Number(era.slice(0, 4));
  // "Años 80", pero "Años 1900" y "Años 2010" para no confundir siglos.
  return decade === 1900 || decade >= 2000 ? `Años ${String(decade)}` : `Años ${era.slice(2, 4)}`;
}
