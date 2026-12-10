// Cálculos del cielo (Starfield.tsx), sin canvas para poder probarlos.
//
// Cada estrella está en un espacio 3D delante del jugador: x en [-1, 1], y en
// [-1, 0] (sobre el horizonte; las del túnel, debajo, en [0, 1]) y una
// profundidad z en (0, 1]. Se proyecta desde el punto de fuga del horizonte:
// cuanto menor es z, más lejos del centro cae. En crucero z no cambia y la
// estrella solo titila; con warp > 0 z baja (la estrella viene hacia el
// jugador) y se pinta una estela hasta donde estaba un instante antes. Cada
// estrella tiene su velocidad y su largo de estela, y algunas se quedan en punto.

export interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  tint: string;
  /** Periodo del titileo, en ms. */
  period: number;
  phase: number;
  /** Multiplica la velocidad del salto: unas van más rápido que otras. */
  speed: number;
  /** Multiplica el largo de la estela. */
  trail: number;
  /** Se queda en punto (sin estela) aunque se mueva. */
  dot: boolean;
}

/** Tonos del rótulo: blanco, rosa pálido, lila y azul del portal. */
const TINTS = ['#ffffff', '#ffd9f4', '#e6d4ff', '#cfeaff'];

export const MAX_STARS = 120;
/** Una estrella por cada tantos px² de ventana, hasta MAX_STARS. */
const AREA_PER_STAR = 9000;
/** Profundidad mínima: más cerca, la estrella vuelve al fondo. */
const NEAR = 0.08;
/** Cuánto se acerca una estrella por segundo con warp = 1 y speed = 1. */
const WARP_SPEED = 2.2;
/** Longitud de la estela, en segundos de recorrido, con warp = 1 y trail = 1. */
const TRAIL = 0.08;
/** Parte de las estrellas que se quedan en punto. */
const DOTS = 0.15;

export function starCount(width: number, height: number): number {
  return Math.min(MAX_STARS, Math.round((width * height) / AREA_PER_STAR));
}

/** Una estrella del cielo, o del túnel (bajo el horizonte) con below. */
export function makeStar(random: () => number = Math.random, below = false): Star {
  return {
    x: random() * 2 - 1,
    y: below ? random() : -random(),
    z: 0.25 + random() * 0.75,
    size: 0.6 + random() * 1.2,
    tint: TINTS[Math.floor(random() * TINTS.length)] ?? '#ffffff',
    period: 2500 + random() * 4000,
    phase: random() * Math.PI * 2,
    speed: 0.55 + random() * 1.25,
    trail: 0.3 + random() * 1.4,
    dot: random() < DOTS,
  };
}

/** Punto de pantalla de una estrella a profundidad z (escala = medio lado mayor). */
export function project(
  star: Pick<Star, 'x' | 'y'>,
  z: number,
  cx: number,
  cy: number,
  scale: number,
): { x: number; y: number } {
  return { x: cx + (star.x * scale * 0.25) / z, y: cy + (star.y * scale * 0.25) / z };
}

/** Profundidad tras dt ms a la velocidad warp. Al pasar de NEAR vuelve al fondo. */
export function advance(z: number, dtMs: number, warpValue: number, speed = 1): number {
  const next = z - (WARP_SPEED * speed * warpValue * dtMs) / 1000;
  return next > NEAR ? next : next + (1 - NEAR);
}

/** Profundidad del extremo de la estela: igual que z (sin estela) con warp = 0. */
export function trailDepth(z: number, warpValue: number, trail = 1, speed = 1): number {
  return Math.min(1, z + WARP_SPEED * speed * warpValue * TRAIL * trail);
}

/** Grosor de la estela: finas, algo más gruesas cuanto más cerca. */
export function trailWidth(star: Pick<Star, 'size'>, z: number): number {
  return star.size * (0.25 + (1 - z) * 0.45);
}

/** Opacidad del titileo, entre 0.2 y 1. */
export function twinkle(star: Pick<Star, 'period' | 'phase'>, timeMs: number): number {
  return 0.6 + 0.4 * Math.sin((timeMs / star.period) * Math.PI * 2 + star.phase);
}
