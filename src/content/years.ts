// Curiosidades por año para la pantalla final (spec time-travel-results).
// No son secretas, así que van en el bundle (design.md, decisión 8).
// Generadas con ayuda de IA: revisarlas antes del lanzamiento (design.md, riesgos).
import { MIN_YEAR } from '../domain/yearTravel';
import years from './years.json';

export const CATEGORIES = ['tecnologia', 'cultura', 'sucesos'] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Curiosity {
  text: string;
  category: Category;
  source: string;
}

/** Último año con curiosidades. */
export const LAST_YEAR = 2026;

const BY_YEAR = years as Readonly<Record<string, readonly Curiosity[]>>;

/** Curiosidades de un año, limitado al rango MIN_YEAR..LAST_YEAR. */
export function curiositiesFor(year: number): readonly Curiosity[] {
  const clamped = Math.min(LAST_YEAR, Math.max(MIN_YEAR, Math.trunc(year)));
  return BY_YEAR[String(clamped)] ?? [];
}
