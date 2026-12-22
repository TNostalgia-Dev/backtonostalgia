// Efectos de sonido sintetizados (design.md, decisión 12; design.md de
// sonido-realista-coche, decisión 6): cada efecto es una lista de capas, como
// los sonidos del coche. Cada nota suena doblada por una voz un poco
// desafinada, con un brillo de ruido en el ataque y un eco donde ayuda.
import type { Tier } from '../domain/tiers';
import type { Curve, Layer } from './carSounds';

export type EffectName =
  | 'accepted'
  | 'rejected'
  | 'tick'
  | 'close'
  | 'count'
  | 'go'
  | 'star'
  | `reveal-${Tier}`
  | 'spark-1'
  | 'spark-2'
  | 'ignite';

/** La segunda voz, unos 10 cents por encima: el coro que quita lo plano. */
const DETUNE = 1.006;

/**
 * Una nota con cuerpo: dos voces (la segunda desafinada), ataque corto, caída
 * al 60 % y final suave. Con slideTo, el tono se desliza hasta ahí.
 */
function voice(
  freq: number,
  at: number,
  duration: number,
  type: OscillatorType = 'square',
  volume = 0.25,
  slideTo?: number,
): Layer[] {
  const until = at + duration;
  const gain = (v: number): Curve => [
    [at, 0],
    [at + 0.005, v],
    [at + Math.min(0.05, duration / 2), v * 0.6],
    [until, 0],
  ];
  const freqs = (k: number): Curve =>
    slideTo === undefined
      ? [[at, freq * k]]
      : [
          [at, freq * k],
          [until, slideTo * k],
        ];
  return [
    { source: type, at, until, freq: freqs(1), gain: gain(volume * 0.6) },
    { source: type, at, until, freq: freqs(DETUNE), gain: gain(volume * 0.45) },
  ];
}

/** Brillo del ataque: un soplo de ruido agudo muy corto. */
function sparkle(at: number, duration = 0.04, volume = 0.12): Layer {
  return {
    source: 'noise',
    at,
    until: at + duration,
    filter: { type: 'highpass', freq: [[at, 6000]] },
    gain: [
      [at, 0],
      [at + 0.002, volume],
      [at + duration, 0],
    ],
  };
}

/** Manda las capas al eco común (0-1). */
const withEcho = (echo: number, layers: Layer[]): Layer[] =>
  layers.map((layer) => ({ ...layer, echo }));

// Notas (Hz)
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;
const A4 = 440;

export const EFFECTS: Readonly<Record<EffectName, readonly Layer[]>> = {
  accepted: withEcho(0.25, [
    ...voice(E5, 0, 0.06),
    ...voice(C6, 0.06, 0.14),
    ...voice(C6 * 2, 0.06, 0.2, 'triangle', 0.08),
    sparkle(0.06),
  ]),
  rejected: voice(220, 0, 0.18, 'square', 0.2, 110),
  tick: voice(1760, 0, 0.03, 'triangle', 0.18),
  close: withEcho(0.2, [...voice(G5, 0, 0.08), ...voice(E5, 0.08, 0.08), ...voice(C5, 0.16, 0.16)]),
  // Salida de carreras: tres pitidos graves y uno agudo y largo.
  count: [...voice(A4, 0, 0.16, 'square', 0.22), ...voice(A4 / 2, 0, 0.16, 'triangle', 0.15)],
  go: withEcho(0.3, [
    ...voice(A4 * 2, 0, 0.6, 'square', 0.25),
    ...voice(A4 * 4, 0, 0.45, 'triangle', 0.1),
    sparkle(0, 0.06, 0.15),
  ]),
  // Destello de una estrella del revelado: suave, agudo y con eco.
  star: withEcho(0.35, [
    ...voice(C6, 0, 0.12, 'triangle', 0.14),
    ...voice(C6 * 2, 0, 0.08, 'sine', 0.05),
    sparkle(0, 0.03, 0.06),
  ]),
  // Las rarezas: más brillo y más eco cuanto más raras.
  'reveal-siempre': withEcho(0.1, voice(C5, 0, 0.12, 'triangle', 0.3)),
  'reveal-ayer': withEcho(0.15, [
    ...voice(C5, 0, 0.08, 'triangle', 0.3),
    ...voice(E5, 0.08, 0.12, 'triangle', 0.3),
  ]),
  'reveal-retro': withEcho(0.2, [
    ...voice(C5, 0, 0.07),
    ...voice(E5, 0.07, 0.07),
    ...voice(G5, 0.14, 0.14),
    sparkle(0.14),
  ]),
  'reveal-vintage': withEcho(0.3, [
    ...voice(C5, 0, 0.06),
    ...voice(E5, 0.06, 0.06),
    ...voice(G5, 0.12, 0.06),
    ...voice(C6, 0.18, 0.2),
    sparkle(0.18, 0.06),
  ]),
  // Distinto de todos: arpegio largo y brillante, con mucho eco.
  'reveal-reliquia': withEcho(0.4, [
    ...voice(C5, 0, 0.07),
    ...voice(E5, 0.07, 0.07),
    ...voice(G5, 0.14, 0.07),
    ...voice(C6, 0.21, 0.07),
    ...voice(G5, 0.28, 0.07),
    ...voice(C6, 0.35, 0.35),
    ...voice(C6 * 2, 0.35, 0.35, 'triangle', 0.12),
    sparkle(0.35, 0.1, 0.15),
  ]),
  // Letra fundida del letrero (spec brand-header): zumbido eléctrico grave que
  // intenta arrancar, más largo en el segundo intento, y "bzzt-ting" al encenderse.
  'spark-1': voice(140, 0, 0.08, 'sawtooth', 0.12, 90),
  'spark-2': [
    ...voice(120, 0, 0.1, 'sawtooth', 0.12, 150),
    ...voice(150, 0.12, 0.14, 'sawtooth', 0.12, 80),
  ],
  ignite: [
    ...voice(110, 0, 0.1, 'sawtooth', 0.12, 160),
    ...voice(160, 0.1, 0.12, 'sawtooth', 0.1, 120),
    ...withEcho(0.25, voice(C6 * 2, 0.24, 0.3, 'triangle', 0.12)),
  ],
};

/** Las capas subidas step semitonos: tono y filtros por 2^(step/12). */
export function transpose(layers: readonly Layer[], step: number): Layer[] {
  if (step === 0) return [...layers];
  const k = 2 ** (step / 12);
  const scale = (curve: Curve): Curve => curve.map(([t, v]) => [t, v * k] as const);
  return layers.map((layer) => ({
    ...layer,
    ...(layer.freq && { freq: scale(layer.freq) }),
    ...(layer.filter && { filter: { ...layer.filter, freq: scale(layer.filter.freq) } }),
  }));
}

/** Escala pentatónica mayor: grados de los destellos del revelado, hasta dos octavas. */
const PENTATONIC = [0, 2, 4, 7, 9];
export function starStep(index: number): number {
  const i = Math.min(index, 2 * PENTATONIC.length);
  return 12 * Math.floor(i / PENTATONIC.length) + (PENTATONIC[i % PENTATONIC.length] ?? 0);
}

/** Paso de la racha: un semitono por acierto previo de la pregunta, hasta una octava. */
export function streakStep(previous: number): number {
  return Math.min(previous, 12);
}

/** Efecto del revelado según la mejor rareza encontrada. */
export function revealEffect(bestTier: Tier): EffectName {
  return `reveal-${bestTier}`;
}
