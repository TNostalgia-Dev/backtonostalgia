// Ayudas de la animación del viaje (TravelAnimation.tsx).

/** Duración de la cuenta: más larga cuantos más años, entre 1 y 3 s. */
export function travelDuration(yearsBack: number): number {
  return Math.min(3000, 1000 + yearsBack * 20);
}

/** Pausa en el año de destino antes de pasar a la pantalla final. */
export const ARRIVAL_PAUSE_MS = 700;

export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
