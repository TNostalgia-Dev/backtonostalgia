// El coche del escenario (spec scene-car, design.md de delorean-viajero,
// decisiones 4 y 5): dónde está y cómo se inclina en cada fotograma, y su
// estela. Todo puro, con el azar inyectado, para probarlo sin canvas.
import { HORIZON, smoothstep } from './scene';

/** Caja del coche: la proporción de public/delorean.webp (1265 × 861 recortada). */
export const CAR_BOX = { w: 100, h: 68 } as const;

/** Sitio de crucero: a esta fracción de la autopista bajo el horizonte. */
const ROAD_SPOT = 0.45;
/** Volando: centro del coche a esta fracción del alto, y más cerca de la cámara. */
const FLY_Y = 0.45;
const FLY_SCALE = 1.3;
/**
 * Volando se aleja: desde que despega, su tamaño baja sin parar hacia
 * FLY_FAR (fracción del tamaño de vuelo), con constante de tiempo FLY_FAR_MS.
 */
const FLY_FAR = 0.45;
const FLY_FAR_MS = 1500;
/**
 * Vuelo: el coche serpentea al azar alrededor del centro a velocidad
 * constante (stepWander), sin tramos rectos. Zona en fracción del ancho y del
 * alto (fuera de ella lo atrae el centro), velocidad en anchos por segundo,
 * giro máximo (rad/s), fuerza de la atracción por radián que le falte para
 * mirar al centro, y en cuánto tiempo (s) se asientan el giro y la
 * inclinación.
 */
export const WANDER_HALF_W = 0.18;
export const WANDER_HALF_H = 0.15;
/**
 * El vuelo es un plano visto en perspectiva: lo que avanza en vertical se ve
 * comprimido por este factor, como si fuera hacia el fondo o hacia la cámara.
 * Así las curvas pueden ser amplias sin que el coche suba hasta el letrero.
 */
export const WANDER_DEPTH = 0.45;
export const WANDER_SPEED = 0.24;
export const WANDER_TURN = 5;
const WANDER_STEER = 6;
export const WANDER_TURN_EASE = 0.18;
/** Frecuencias (rad/s) entre las que se sortean las dos ondas del serpenteo. */
const WANDER_WAVE_MIN = 2;
const WANDER_WAVE_MAX = 4.5;
/** Giro máximo del serpenteo (rad/s): suave; WANDER_TURN queda para volver al centro. */
const WANDER_MEANDER = 3;
const WANDER_BANK_EASE = 0.3;
const MAX_TILT = (12 * Math.PI) / 180;
/**
 * Crucero: quieto, con un traqueteo de vez en cuando. El tiempo se parte en
 * tramos de JOLT_EVERY_MS; en JOLT_CHANCE de ellos, en un momento al azar, el
 * coche vibra JOLT_MS a JOLT_HZ, empezando en JOLT_PX y apagándose.
 */
export const JOLT_PX = 1.5;
export const JOLT_MS = 220;
const JOLT_HZ = 25;
const JOLT_EVERY_MS = 2500;
const JOLT_CHANCE = 0.6;

export interface PoseInput {
  /** Tamaño de la ventana en px. */
  w: number;
  h: number;
  warp: number;
  /** carLift, carEntry y carVanish de scene.ts. */
  lift: number;
  entry: number;
  vanish: number;
  /** Desplazamiento y rumbo del vuelo (stepWander). */
  wander: Pick<Wander, 'x' | 'y' | 'bank' | 'flown'>;
  /** Reloj en ms, para el traqueteo. */
  time: number;
}

export interface CarPose {
  /** Centro del coche en px. */
  x: number;
  y: number;
  /** Ancho dibujado en px (ya con la escala). */
  width: number;
  /** Escala respecto al tamaño de crucero. */
  scale: number;
  /** Inclinación en radianes: positiva hacia la derecha. */
  tilt: number;
  /** Intensidad del resplandor: 1 en crucero. */
  glow: number;
  visible: boolean;
}

/** Ancho de crucero: clamp(44px, 7vw, 84px). */
export function carWidth(w: number): number {
  return Math.min(84, Math.max(44, w * 0.07));
}

/** Azar fijo de un número entero, entre 0 y 1. */
function hash(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Desplazamiento vertical en px del traqueteo en crucero: 0 casi siempre y, de
 * vez en cuando, una vibración corta que se apaga. Depende solo del reloj, así
 * que cada instante da siempre lo mismo.
 */
export function cruiseJolt(time: number): number {
  const slot = Math.floor(time / JOLT_EVERY_MS);
  if (hash(slot) >= JOLT_CHANCE) return 0;
  const start = hash(slot + 0.5) * (JOLT_EVERY_MS - JOLT_MS);
  const t = time - slot * JOLT_EVERY_MS - start;
  if (t < 0 || t >= JOLT_MS) return 0;
  const fade = (1 - t / JOLT_MS) ** 2;
  return JOLT_PX * fade * Math.sin((t / 1000) * 2 * Math.PI * JOLT_HZ);
}

export function carPose({ w, h, warp, lift, entry, vanish, wander, time }: PoseInput): CarPose {
  const fly = smoothstep(0, 1, lift);
  const ground = 1 - fly;
  const baseWidth = carWidth(w);
  const far = FLY_FAR + (1 - FLY_FAR) * Math.exp(-wander.flown / FLY_FAR_MS);
  const scale = (1 + (FLY_SCALE * far - 1) * fly) * (1 - 0.95 * vanish);
  const width = baseWidth * scale;
  const height = width * (CAR_BOX.h / CAR_BOX.w);

  const roadY = h * (HORIZON + (1 - HORIZON) * ROAD_SPOT);
  // Traqueteo de vez en cuando en crucero y, en un salto corto, un temblor
  // fino con la velocidad.
  const bob = ground * cruiseJolt(time);
  const shudder = ground * warp * Math.sin((time / 1000) * 2 * Math.PI * 25);
  const airY = roadY + (h * FLY_Y - roadY + wander.y * WANDER_DEPTH) * fly + bob + shudder;
  // Fuera de la pantalla por abajo, con margen para la estela.
  const belowY = h + height;
  const y = belowY + (airY - belowY) * entry;

  const x = w / 2 + wander.x * fly;
  // Se inclina hacia el lado al que va; subiendo o bajando, recto.
  const tilt = MAX_TILT * fly * wander.bank;
  const glow = 1 + 0.5 * warp + 1.5 * vanish;
  return { x, y, width, scale, tilt, glow, visible: y - height / 2 < h && scale > 0.06 };
}

/** Vuelo al azar: posición respecto al centro del vuelo (px), rumbo y serpenteo. */
export interface Wander {
  x: number;
  y: number;
  /** Rumbo en radianes: 0 hacia la derecha, π/2 hacia abajo. */
  heading: number;
  /** Velocidad de giro en rad/s. */
  omega: number;
  /** Inclinación entre -1 (izquierda) y 1 (derecha), que sigue al rumbo con retardo. */
  bank: number;
  /** ms desde que despegó (para alejarse). */
  flown: number;
  /** Las dos ondas del serpenteo: frecuencias (rad/s) y fases, sorteadas en cada vuelo. */
  waves: [number, number, number, number];
}

export function newWander(): Wander {
  return { x: 0, y: 0, heading: 0, omega: 0, bank: 0, flown: 0, waves: [0, 0, 0, 0] };
}

/** Ángulo equivalente entre -π y π. */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Avanza el vuelo: siempre a la misma velocidad y siempre girando un poco,
 * nunca en línea recta. El giro que pide sale de dos ondas lentas con
 * frecuencias y fases al azar (el serpenteo); al salirse de la zona, pesa más
 * volver hacia el centro. El giro real no cambia de golpe: se acerca al que
 * pide en unos WANDER_TURN_EASE s, con un máximo de WANDER_TURN rad/s. En la
 * carretera vuelve al centro con un rumbo nuevo al azar, casi horizontal, y
 * ondas nuevas, así que cada vuelo es distinto. Modifica y devuelve el mismo
 * estado.
 */
export function stepWander(
  state: Wander,
  dtMs: number,
  w: number,
  h: number,
  lift: number,
  random: () => number = Math.random,
): Wander {
  if (lift <= 0) {
    state.x = 0;
    state.y = 0;
    // Sale hacia un lado al azar, casi en horizontal: hacia arriba o abajo se saldría de la zona.
    state.heading = (random() < 0.5 ? 0 : Math.PI) + (random() * 2 - 1) * 0.5;
    state.omega = 0;
    state.bank = 0;
    state.flown = 0;
    const wave = () => WANDER_WAVE_MIN + random() * (WANDER_WAVE_MAX - WANDER_WAVE_MIN);
    state.waves = [wave(), random() * 2 * Math.PI, wave(), random() * 2 * Math.PI];
    return state;
  }
  const dt = dtMs / 1000;
  state.flown += dtMs;
  const speed = WANDER_SPEED * w; // px/s
  const t = state.flown / 1000;
  const [f1, p1, f2, p2] = state.waves;
  const meander = WANDER_MEANDER * (0.6 * Math.sin(f1 * t + p1) + 0.4 * Math.sin(f2 * t + p2));
  // Cuánto se ha salido de la zona (elipse): a partir de 0,5 empieza a pesar
  // volver al centro, y desde 1,2 manda del todo.
  const out = Math.hypot(state.x / (WANDER_HALF_W * w), state.y / (WANDER_HALF_H * h));
  const pull = smoothstep(0.5, 1.2, out);
  const home = WANDER_STEER * wrap(Math.atan2(-state.y, -state.x) - state.heading);
  const desired = Math.max(-WANDER_TURN, Math.min(WANDER_TURN, meander * (1 - pull) + home * pull));
  state.omega += (desired - state.omega) * (1 - Math.exp(-dt / WANDER_TURN_EASE));
  state.heading = wrap(state.heading + state.omega * dt);
  state.bank += (Math.cos(state.heading) - state.bank) * (1 - Math.exp(-dt / WANDER_BANK_EASE));
  state.x += Math.cos(state.heading) * speed * dt;
  state.y += Math.sin(state.heading) * speed * dt;
  return state;
}

/** Un punto de la caja del coche (CAR_BOX) en px de pantalla, con su pose. */
export function carPoint(pose: CarPose, bx: number, by: number): { x: number; y: number } {
  const k = pose.width / CAR_BOX.w;
  const dx = (bx - CAR_BOX.w / 2) * k;
  const dy = (by - CAR_BOX.h / 2) * k;
  const cos = Math.cos(pose.tilt);
  const sin = Math.sin(pose.tilt);
  return { x: pose.x + dx * cos - dy * sin, y: pose.y + dx * sin + dy * cos };
}

/** Dónde apoya cada rueda, en unidades de CAR_BOX (medido en public/delorean.webp). */
export const WHEELS = [
  [10, 67.5],
  [89, 67.5],
] as const;

export interface Streak {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Intensidad entre 0 y 1: opacidad y largo. */
  strength: number;
}

/**
 * Estelas finas de las ruedas, solo mientras el coche corre por la autopista
 * sin despegar (salto corto): una por rueda, hacia el borde inferior siguiendo
 * la perspectiva de la autopista (desde su punto de fuga, en el horizonte), más
 * largas cuanto más rápido va. Se apagan en cuanto empieza a despegar y no
 * salen mientras el coche está entrando por abajo tras un destello.
 */
export function wheelStreaks(
  pose: CarPose,
  w: number,
  h: number,
  warp: number,
  lift: number,
  entry: number,
): Streak[] {
  const ground = 1 - smoothstep(0, 1, lift);
  const strength = warp * ground * ground;
  if (!pose.visible || entry < 1 || strength < 0.02) return [];
  return WHEELS.map(([bx, by]) => groundLine(pose, w, h, bx, by, strength, strength));
}

/**
 * Línea en el suelo desde una rueda hacia el borde inferior, por la recta que
 * sale del punto de fuga de la autopista (en el horizonte), que recorre la
 * fracción dada de la distancia hasta el borde.
 */
function groundLine(
  pose: CarPose,
  w: number,
  h: number,
  bx: number,
  by: number,
  fraction: number,
  strength: number,
): Streak {
  const { x, y } = carPoint(pose, bx, by);
  const reach = Math.max(0, h - y) * fraction;
  const k = reach / Math.max(1, y - h * HORIZON);
  return { x1: x, y1: y, x2: x + (x - w / 2) * k, y2: y + reach, strength };
}

/**
 * Fuego en el suelo tras el destello: mientras el coche entra por abajo, sus
 * ruedas dejan dos surcos ardiendo hasta el borde inferior; al llegar a su
 * sitio, el fuego se apaga poco a poco en FIRE_FADE_MS.
 */
export const FIRE_FADE_MS = 1200;
export const MAX_FLAMES = 160;
/** Llamas por ms y por surco, con el fuego al máximo. */
const FLAMES_PER_MS = 0.3;

/** Calor del fuego: 1 mientras el coche entra por abajo; luego baja hasta 0. */
export function stepHeat(heat: number, dtMs: number, entry: number): number {
  if (entry < 1) return 1;
  return Math.max(0, heat - dtMs / FIRE_FADE_MS);
}

/** Los dos surcos de fuego: de cada rueda al borde inferior. */
export function fireTracks(pose: CarPose, w: number, h: number, heat: number): Streak[] {
  if (heat <= 0) return [];
  return WHEELS.map(([bx, by]) => groundLine(pose, w, h, bx, by, 1, heat)).filter(
    (track) => track.y2 - track.y1 > 1,
  );
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

export const MAX_PARTICLES = 200;
/** Partículas por ms y por piloto a toda velocidad. */
const EMIT_PER_MS = 0.12;

/**
 * Estela: nacen en los pilotos según la velocidad, bajan y se abren (el mundo
 * pasa hacia la cámara) y mueren al acabar su vida (400-700 ms). Modifica y
 * devuelve la misma lista.
 */
export function stepTrail(
  particles: Particle[],
  dtMs: number,
  warp: number,
  emitters: readonly { x: number; y: number }[],
  random: () => number = Math.random,
): Particle[] {
  age(particles, dtMs);
  if (warp <= 0.02) return particles;
  for (const at of emitters) {
    const n = EMIT_PER_MS * warp * dtMs;
    let k = Math.floor(n) + (random() < n % 1 ? 1 : 0);
    while (k-- > 0 && particles.length < MAX_PARTICLES) {
      particles.push({
        x: at.x + (random() - 0.5) * 3,
        y: at.y,
        vx: (random() - 0.5) * 0.08,
        vy: 0.12 + random() * 0.22 * (0.5 + warp),
        life: 0,
        max: 400 + random() * 300,
      });
    }
  }
  return particles;
}

/** Envejece, mueve y quita las partículas que acaban su vida. */
function age(particles: Particle[], dtMs: number) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (p === undefined) continue;
    p.life += dtMs;
    if (p.life >= p.max) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dtMs;
    p.y += p.vy * dtMs;
  }
}

/**
 * Llamas de los surcos: nacen en un punto al azar de cada surco, más cuanto
 * más calor queda, suben un poco y mueren en 300-700 ms. Modifica y devuelve
 * la misma lista.
 */
export function stepFlames(
  flames: Particle[],
  dtMs: number,
  heat: number,
  tracks: readonly Streak[],
  random: () => number = Math.random,
): Particle[] {
  age(flames, dtMs);
  for (const track of tracks) {
    const n = FLAMES_PER_MS * heat * dtMs;
    let k = Math.floor(n) + (random() < n % 1 ? 1 : 0);
    while (k-- > 0 && flames.length < MAX_FLAMES) {
      const t = random();
      flames.push({
        x: track.x1 + (track.x2 - track.x1) * t + (random() - 0.5) * 3,
        y: track.y1 + (track.y2 - track.y1) * t,
        vx: (random() - 0.5) * 0.02,
        vy: -(0.02 + random() * 0.05),
        life: 0,
        max: 300 + random() * 400,
      });
    }
  }
  return flames;
}

/**
 * En vuelo, las partículas del escape parecerían polvo cayendo: se
 * apagan al despegar (a mitad del despegue ya no sale ninguna) y su lugar lo
 * toma la estela de luz (stepRibbon).
 */
export function trailWarp(warp: number, lift: number): number {
  return warp * (1 - smoothstep(0, 0.5, lift));
}

/**
 * Estela de luz en vuelo: el recorrido reciente de cada escape (los bloques
 * rectangulares de encima de los pilotos). Cada
 * punto vive RIBBON_MS y deriva hacia abajo (hacia la cámara: lo que deja
 * atrás se acerca mientras el coche se aleja).
 */
export const RIBBON_MS = 380;
const RIBBON_DRIFT = 0.12; // px/ms

export interface RibbonPoint {
  x: number;
  y: number;
  age: number;
}

/** Envejece la estela y, si se da, añade el punto actual del escape. Modifica y devuelve la misma lista. */
export function stepRibbon(
  points: RibbonPoint[],
  dtMs: number,
  at: { x: number; y: number } | null,
): RibbonPoint[] {
  for (const point of points) {
    point.age += dtMs;
    point.y += RIBBON_DRIFT * dtMs;
  }
  while (points.length > 0 && (points[0]?.age ?? 0) >= RIBBON_MS) points.shift();
  if (at) points.push({ x: at.x, y: at.y, age: 0 });
  return points;
}
