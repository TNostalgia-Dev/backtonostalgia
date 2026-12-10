// Ayudas del viaje en el tiempo (salto entre preguntas y llegada final).

/** Pausa en la llegada, con el año de destino, antes de pasar a Resultados. */
export const ARRIVAL_PAUSE_MS = 1600;

export function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
