// Tema de la época de destino (spec time-travel-results, "Estética de época";
// design.md de resultados-vivos, decisión 4): pone data-era en <html> mientras
// el componente lo pida, antes de pintar. Con arriving, además, data-era-arriving
// activa la transición de 1 s de index.css (la llegada desde el último salto);
// con movimiento reducido el tema se aplica de golpe.
import { useLayoutEffect } from 'react';
import type { Era } from '../domain/eras';
import { prefersReducedMotion } from '../game/travel';

export function useEraTheme(era: Era | null, arriving = false) {
  useLayoutEffect(() => {
    if (era === null) return;
    const root = document.documentElement;
    if (arriving && !prefersReducedMotion()) root.setAttribute('data-era-arriving', '');
    root.dataset.era = era;
    return () => {
      delete root.dataset.era;
      root.removeAttribute('data-era-arriving');
    };
  }, [era, arriving]);
}
