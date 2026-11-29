// Parpadeo del letrero de neón (spec brand-header, design de
// letrero-neon-tubos-fundidos): qué pieza parpadea, cuándo y si se funde. Todo
// puro, con el azar inyectado, para poder probarlo sin animaciones ni relojes.

/** Una pieza del letrero: una letra de "BACK" o "NOSTALGIA", la flecha o "TO". */
export interface NeonPiece {
  /** Lo que se ve (la flecha no tiene texto). */
  label: string;
  /** Solo las letras se pueden fundir. */
  fusible: boolean;
}

const letters = (word: string): NeonPiece[] => [...word].map((label) => ({ label, fusible: true }));

/** Índices estables: 0-3 "BACK", 4 flecha, 5 "TO", 6-14 "NOSTALGIA". */
export const BACK_START = 0;
export const ARROW_INDEX = 4;
export const TO_INDEX = 5;
export const NOSTALGIA_START = 6;

export const NEON_PIECES: readonly NeonPiece[] = [
  ...letters('Back'),
  { label: '', fusible: false },
  { label: 'to', fusible: false },
  ...letters('Nostalgia'),
];

/** Opacidad del tubo apagado: se ve el cristal, sin luz (igual que .is-fused en index.css). */
export const OFF_OPACITY = 0.22;

/** Nada se funde en los primeros 30 s desde que se carga la página. */
export const FUSE_GRACE_MS = 30_000;

/** Probabilidad de que una ráfaga sobre una letra la funda: que sorprenda. */
export const FUSE_CHANCE = 0.03;

const MIN_DELAY_MS = 4_000;
const MAX_DELAY_MS = 15_000;

/** Tramo de un patrón: encendida o apagada durante unos milisegundos. */
export type Segment = readonly [on: boolean, ms: number];

/** Secuencia de tramos; al acabar, la pieza queda en el estado de su clase CSS. */
export type Pattern = readonly Segment[];

/** Ráfagas al azar: la pieza empieza y acaba encendida, con 1 o 2 destellos. */
export const BURSTS: readonly Pattern[] = [
  // chispa
  [
    [true, 40],
    [false, 70],
    [true, 40],
  ],
  // tartamudeo
  [
    [true, 30],
    [false, 60],
    [true, 90],
    [false, 120],
    [true, 50],
  ],
  // fallo largo
  [
    [true, 30],
    [false, 380],
    [true, 60],
    [false, 260],
    [true, 60],
  ],
];

/** Ráfaga que termina fundida: chisporrotea y se queda apagada. */
export const FUSE_BURST: Pattern = [
  [true, 30],
  [false, 60],
  [true, 80],
  [false, 230],
];

/** Intentos de encendido de la letra fundida: el segundo, más largo. */
export const ATTEMPTS: readonly [Pattern, Pattern] = [
  [
    [false, 30],
    [true, 70],
    [false, 40],
  ],
  [
    [false, 30],
    [true, 60],
    [false, 90],
    [true, 140],
    [false, 40],
  ],
];

/** Tercer clic: chisporrotea y se queda encendida. */
export const IGNITE: Pattern = [
  [false, 30],
  [true, 50],
  [false, 80],
  [true, 70],
  [false, 120],
  [true, 150],
];

export function patternDuration(pattern: Pattern): number {
  return pattern.reduce((total, [, ms]) => total + ms, 0);
}

/** Destellos de un patrón: cada vez que la pieza se enciende tras estar apagada. */
export function countFlashes(pattern: Pattern): number {
  let flashes = 0;
  for (let i = 1; i < pattern.length; i++) {
    const previous = pattern[i - 1];
    const current = pattern[i];
    if (previous !== undefined && current !== undefined && !previous[0] && current[0]) flashes++;
  }
  return flashes;
}

/** Fotogramas para Element.animate: saltos secos de opacidad, sin fundidos. */
export function toKeyframes(pattern: Pattern): Keyframe[] {
  const total = patternDuration(pattern);
  const frames: Keyframe[] = [];
  let elapsed = 0;
  for (const [on, ms] of pattern) {
    const opacity = on ? 1 : OFF_OPACITY;
    frames.push({ opacity, offset: elapsed / total });
    elapsed += ms;
    frames.push({ opacity, offset: elapsed / total });
  }
  return frames;
}

const pick = <T>(random: () => number, items: readonly T[]): T => {
  const item = items[Math.min(items.length - 1, Math.floor(random() * items.length))];
  if (item === undefined) throw new Error('lista vacía');
  return item;
};

/** Espera hasta la próxima ráfaga: entre 4 y 15 s. */
export function nextDelay(random: () => number): number {
  return MIN_DELAY_MS + random() * (MAX_DELAY_MS - MIN_DELAY_MS);
}

export interface BurstPlan {
  piece: number;
  pattern: Pattern;
  fuses: boolean;
}

/**
 * Qué pieza parpadea y si se funde. Nunca elige la fundida, nunca funde la
 * flecha ni "TO", nunca funde con otra ya fundida ni antes de FUSE_GRACE_MS.
 */
export function planBurst(
  random: () => number,
  { elapsedMs, fusedIndex }: { elapsedMs: number; fusedIndex: number | null },
): BurstPlan {
  const candidates = NEON_PIECES.map((_, index) => index).filter((index) => index !== fusedIndex);
  const piece = pick(random, candidates);
  const fuses =
    NEON_PIECES[piece]?.fusible === true &&
    fusedIndex === null &&
    elapsedMs >= FUSE_GRACE_MS &&
    random() < FUSE_CHANCE;
  return { piece, fuses, pattern: fuses ? FUSE_BURST : pick(random, BURSTS) };
}
