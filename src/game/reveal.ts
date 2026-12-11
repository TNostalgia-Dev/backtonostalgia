// Revelado como estrellas (design.md de juego-vivo, decisiones 4 y 5): en qué
// orden y cuándo se enciende cada estrella, y dónde va en el cielo.
import type { RevealedAnswer } from './types';

/** Paso máximo entre estrellas y tiempo que tardan todas menos la mejor. */
const MAX_STEP_MS = 250;
const CASCADE_MS = 3000;
/** Pausa antes de la mejor estrella y del titular. */
export const BEST_PAUSE_MS = 700;
export const HEADLINE_DELAY_MS = 600;
/** Antes de la primera estrella: el escenario se despeja y el enunciado sube a su sitio. */
export const INTRO_MS = 400;

/** Al pulsar "Viajar", las estrellas se retiran de una en una (en el orden en que se encendieron). */
export const RETIRE_STAR_MS = 250;
const RETIRE_STEP_MS = 80;
const RETIRE_SPREAD_MS = 950;

/** Pausa entre la retirada de una estrella y la siguiente. */
export function retireStep(n: number): number {
  return n <= 1 ? 0 : Math.min(RETIRE_STEP_MS, RETIRE_SPREAD_MS / (n - 1));
}

/** Lo que tarda en retirarse todo el cielo de respuestas (como mucho 1,2 s). */
export function retireMs(n: number): number {
  return n === 0 ? 0 : (n - 1) * retireStep(n) + RETIRE_STAR_MS;
}

export interface StarCue {
  answer: RevealedAnswer;
  /** Orden en que la dio el jugador. */
  index: number;
  /** Cuándo se enciende (ms desde el cierre). */
  at: number;
  best: boolean;
}

/**
 * De menos a más puntos (a igualdad, en el orden en que se dieron), en cascada
 * y con una pausa antes de la mejor. Todo acaba antes de 6 s sea cual sea n.
 */
export function revealSchedule(answers: readonly RevealedAnswer[]): {
  stars: StarCue[];
  headlineAt: number;
} {
  const n = answers.length;
  if (n === 0) return { stars: [], headlineAt: INTRO_MS + HEADLINE_DELAY_MS };
  const step = Math.min(MAX_STEP_MS, CASCADE_MS / n);
  const stars = answers
    .map((answer, index) => ({ answer, index }))
    .sort((a, b) => a.answer.points - b.answer.points || a.index - b.index)
    .map((cue, i) => ({
      ...cue,
      best: i === n - 1,
      at: INTRO_MS + (i === n - 1 ? (n - 1) * step + (n > 1 ? BEST_PAUSE_MS : 0) : i * step),
    }));
  return { stars, headlineAt: (stars.at(-1)?.at ?? 0) + HEADLINE_DELAY_MS };
}

/** Generador pseudoaleatorio con semilla (mulberry32): mismas estrellas al recargar. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface StarSpot {
  /** Posición en % de la capa del cielo (el centro de la estrella). */
  x: number;
  y: number;
  /** Celda de la rejilla: una estrella por celda, así no se solapan. */
  cell: number;
}

/**
 * Coloca n estrellas en la capa del cielo, que acaba encima del titular: una
 * rejilla con huecos de sobra, celdas elegidas al azar con semilla y un
 * desplazamiento dentro de cada celda, para que no parezca una tabla.
 */
export function starLayout(n: number, seed: number, maxCols = 6): StarSpot[] {
  // ponytail: con decenas de respuestas en el móvil las etiquetas se tocan; agrupar si pasa.
  const cols = Math.max(1, Math.min(maxCols, Math.ceil(Math.sqrt(n * 1.6))));
  const rows = Math.max(1, Math.ceil((n * 1.3) / cols));
  const random = seeded(seed);
  const cells = Array.from({ length: cols * rows }, (_, i) => i);
  // Fisher-Yates con la semilla.
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j]!, cells[i]!];
  }
  return cells.slice(0, n).map((cell) => {
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    return {
      cell,
      x: ((col + 0.25 + random() * 0.5) / cols) * 100,
      y: ((row + 0.25 + random() * 0.5) / rows) * 100,
    };
  });
}
