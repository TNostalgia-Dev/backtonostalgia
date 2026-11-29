// Efectos de sonido sintetizados (design.md, decisión 12): cada efecto es una
// lista de notas de osciladores square/triangle con una envolvente sencilla.
import type { Tier } from '../domain/tiers';

export type EffectName =
  | 'accepted'
  | 'rejected'
  | 'tick'
  | 'close'
  | `reveal-${Tier}`
  | 'travel'
  | 'spark-1'
  | 'spark-2'
  | 'ignite';

export interface Note {
  /** Frecuencia inicial (Hz). */
  freq: number;
  /** Si se indica, la frecuencia se desliza hasta aquí durante la nota. */
  slideTo?: number;
  /** Inicio respecto al comienzo del efecto (s). */
  at: number;
  /** Duración (s). */
  duration: number;
  type: OscillatorType;
  /** Volumen máximo (0-1). */
  volume: number;
}

const n = (
  freq: number,
  at: number,
  duration: number,
  type: OscillatorType = 'square',
  volume = 0.25,
): Note => ({
  freq,
  at,
  duration,
  type,
  volume,
});

// Notas (Hz)
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;
const A4 = 440;
const E4 = 329.63;

export const EFFECTS: Readonly<Record<EffectName, readonly Note[]>> = {
  accepted: [n(E5, 0, 0.06), n(C6, 0.06, 0.1)],
  rejected: [{ ...n(220, 0, 0.18, 'square', 0.2), slideTo: 110 }],
  tick: [n(1760, 0, 0.03, 'triangle', 0.18)],
  close: [n(G5, 0, 0.08), n(E5, 0.08, 0.08), n(C5, 0.16, 0.16)],
  'reveal-siempre': [n(C5, 0, 0.12, 'triangle', 0.3)],
  'reveal-ayer': [n(C5, 0, 0.08, 'triangle', 0.3), n(E5, 0.08, 0.12, 'triangle', 0.3)],
  'reveal-retro': [n(C5, 0, 0.07), n(E5, 0.07, 0.07), n(G5, 0.14, 0.14)],
  'reveal-vintage': [n(C5, 0, 0.06), n(E5, 0.06, 0.06), n(G5, 0.12, 0.06), n(C6, 0.18, 0.2)],
  // Distinto de todos: arpegio largo y brillante, con un eco.
  'reveal-reliquia': [
    n(C5, 0, 0.07),
    n(E5, 0.07, 0.07),
    n(G5, 0.14, 0.07),
    n(C6, 0.21, 0.07),
    n(G5, 0.28, 0.07),
    n(C6, 0.35, 0.35),
    n(C6 * 2, 0.35, 0.35, 'triangle', 0.12),
  ],
  // Barrido descendente: rebobinar en el tiempo.
  travel: [
    { ...n(C6, 0, 1.2, 'square', 0.15), slideTo: E4 },
    { ...n(G5, 0.1, 1.1, 'triangle', 0.15), slideTo: A4 / 2 },
  ],
  // Letra fundida del letrero (spec brand-header): zumbido eléctrico grave que
  // intenta arrancar, más largo en el segundo intento, y "bzzt-ting" al encenderse.
  'spark-1': [{ ...n(140, 0, 0.08, 'sawtooth', 0.12), slideTo: 90 }],
  'spark-2': [
    { ...n(120, 0, 0.1, 'sawtooth', 0.12), slideTo: 150 },
    { ...n(150, 0.12, 0.14, 'sawtooth', 0.12), slideTo: 80 },
  ],
  ignite: [
    { ...n(110, 0, 0.1, 'sawtooth', 0.12), slideTo: 160 },
    { ...n(160, 0.1, 0.12, 'sawtooth', 0.1), slideTo: 120 },
    n(C6 * 2, 0.24, 0.3, 'triangle', 0.12),
  ],
};

/** Efecto del revelado según la mejor rareza encontrada. */
export function revealEffect(bestTier: Tier): EffectName {
  return `reveal-${bestTier}`;
}
