/** Año más antiguo al que se puede viajar. Provisional: se revisará con la media real. */
export const MIN_YEAR = 1850;

export interface TravelResult {
  /** Año al que llega el jugador (nunca anterior a MIN_YEAR). */
  year: number;
  /** Años retrocedidos reales (1 punto = 1 año), aunque se supere el límite. */
  yearsBack: number;
  /** true si la puntuación llevaba más atrás que MIN_YEAR. */
  reachedLimit: boolean;
}

export function travelInTime(currentYear: number, points: number): TravelResult {
  if (!Number.isInteger(points) || points < 0) {
    throw new RangeError(`Puntuación no válida: ${String(points)}`);
  }
  const target = currentYear - points;
  return {
    year: Math.max(MIN_YEAR, target),
    yearsBack: points,
    reachedLimit: target < MIN_YEAR,
  };
}
