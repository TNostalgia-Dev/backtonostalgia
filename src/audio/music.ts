// Música chiptune: un patrón de melodía y bajo que se repite (design.md,
// decisión 12). Las notas son números MIDI; null es un silencio.

export interface Pattern {
  /** Pulsos por minuto; cada paso es una corchea. */
  bpm: number;
  melody: readonly (number | null)[];
  bass: readonly (number | null)[];
}

export function midiToFreq(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

/** Duración de un paso (corchea) en segundos. */
export function stepDuration(bpm: number): number {
  return 60 / bpm / 2;
}

// Do mayor, cuatro compases: C - Am - F - G.
export const THEME: Pattern = {
  bpm: 112,
  melody: [
    72,
    null,
    76,
    79,
    76,
    null,
    72,
    null,
    69,
    null,
    72,
    76,
    72,
    null,
    69,
    null,
    65,
    null,
    69,
    72,
    77,
    76,
    72,
    null,
    67,
    71,
    74,
    79,
    77,
    74,
    71,
    null,
  ],
  bass: [
    48,
    null,
    48,
    null,
    55,
    null,
    55,
    null,
    45,
    null,
    45,
    null,
    52,
    null,
    52,
    null,
    41,
    null,
    41,
    null,
    48,
    null,
    48,
    null,
    43,
    null,
    43,
    null,
    50,
    null,
    50,
    null,
  ],
};
