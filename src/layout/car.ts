// El coche del escenario (spec scene-car, design.md de delorean-viajero,
// decisiones 4 y 5, y de salto-cargado, decisiones 2, 3 y 5): dónde está y
// cómo se inclina en cada fotograma, y su estela. Todo puro, con el azar inyectado, para probarlo sin canvas.
import { CHARGE_WARP, groundSpeed, HOP_BRAKE_CARS, HOP_HEIGHT, HORIZON, smoothstep } from './scene';

/** Caja del coche: la proporción de public/delorean.webp (1265 × 861 recortada). */
export const CAR_BOX = { w: 100, h: 68 } as const;

/** Sitio de crucero: a esta fracción de la autopista bajo el horizonte. */
const ROAD_SPOT = 0.45;
/**
 * Sitio de carga: centro del coche a CHARGE_Y del alto y CHARGE_SIDE del
 * ancho a un lado del centro, más cerca de la cámara (CHARGE_SCALE) y un poco
 * inclinado hacia el centro.
 */
const CHARGE_Y = 0.5;
export const CHARGE_SIDE = 0.15;
export const CHARGE_SCALE = 1.6;
const CHARGE_TILT = (6 * Math.PI) / 180;
/** Vibración de la carga: amplitud máxima (px a escala 1) y frecuencia. */
export const CHARGE_SHAKE_PX = 3;
const CHARGE_HZ = 30;
/**
 * Disparo al horizonte: el coche avanza en profundidad de 1 a 1 + SHOT_DEPTH
 * y, con perspectiva, acaba casi como un punto en el punto de fuga.
 */
const SHOT_DEPTH = 30;
/**
 * Velocidad a la que el coche, cargado, ya está quieto: la vibración se apaga
 * entre CHARGE_WARP y esta, y a partir de aquí salen las estelas de luz.
 */
export const STILL_WARP = CHARGE_WARP + 0.1;
/**
 * Despegue en J: sube casi en vertical y se va girando hacia su lado hasta su
 * sitio de carga. Justo al empezar se aleja un poco (hasta 1 + LIFT_AWAY de
 * profundidad, en la primera fracción LIFT_AWAY_END del recorrido, unos
 * 330 ms con LIFT_EASE) y luego solo se acerca: no empieza a crecer hasta
 * LIFT_GROW_FROM. Se ladea hacia su lado en la curva (LIFT_BANK) y se
 * endereza al llegar.
 */
const LIFT_AWAY = 0.25;
const LIFT_AWAY_END = 0.5;
const LIFT_GROW_FROM = 0.2;
const LIFT_BANK = (14 * Math.PI) / 180;
/** La curva se acerca al sitio de carga desde esta fracción del desnivel por debajo. */
const J_BEND = 0.25;
/**
 * En el punto lejano (sway): eslalon de SLALOM_AMP anchos de coche a cada
 * lado cada SLALOM_MS, ladeándose hasta SLALOM_TILT, y acelerones de ±PULSE
 * de tamaño cada PULSE_MS. En vertical, el eslalon sube y baja FIGURE_AMP
 * anchos dos veces por vuelta (un ocho tumbado) y el coche flota FLOAT_AMP
 * anchos cada FLOAT_MS, un periodo que no encaja con el eslalon para que el
 * vuelo no se repita igual.
 */
const SLALOM_MS = 2500;
const SLALOM_AMP = 1;
const SLALOM_TILT = (10 * Math.PI) / 180;
const PULSE = 0.08;
const PULSE_MS = 1400;
const FIGURE_AMP = 0.3;
const FLOAT_AMP = 0.18;
const FLOAT_MS = 3700;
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
  /** carLift, carCharge, carShot, carSway, carSide y carEntry de scene.ts. */
  lift: number;
  charge: number;
  shot: number;
  sway: number;
  side: number;
  entry: number;
  /** Vuelo al pulsarlo: carHop, carRoll y carLand de scene.ts (0 si no vuela). */
  hop?: number;
  roll?: number;
  land?: number;
  /** Reloj en ms, para el traqueteo y la vibración. */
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

/** Centro vertical del coche en su sitio de crucero, en px. */
function cruiseY(h: number): number {
  return h * (HORIZON + (1 - HORIZON) * ROAD_SPOT);
}

/**
 * Caja vertical del coche en reposo en crucero (sin traqueteo), en px de la
 * ventana. La portada coloca su botón justo debajo (spec daily-challenge).
 */
export function cruiseBox(w: number, h: number): { top: number; bottom: number } {
  const half = (carWidth(w) * (CAR_BOX.h / CAR_BOX.w)) / 2;
  return { top: cruiseY(h) - half, bottom: cruiseY(h) + half };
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
  return JOLT_PX * fade * joltWave(t);
}

/** La onda del traqueteo, de -1 a 1. */
function joltWave(time: number): number {
  return Math.sin((time / 1000) * 2 * Math.PI * JOLT_HZ);
}

/**
 * Punto de la curva en J (bézier cuadrática): de (x0, y0) sube recto y se va
 * girando hasta llegar a (x1, y1). t = 0 en el primero, t = 1 en el segundo.
 */
function jCurve(x0: number, y0: number, x1: number, y1: number, t: number) {
  const cx = x0;
  const cy = y1 + J_BEND * (y0 - y1);
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

/**
 * Dónde está el coche: en la carretera, subiendo en J a su sitio de carga
 * (lift), vibrando mientras carga (charge), alejado hacia el punto de fuga
 * (shot: en su punto lejano durante el viaje, meciéndose con sway, y
 * disparado en el destello).
 */
export function carPose({
  w,
  h,
  warp,
  lift,
  charge,
  shot,
  sway,
  side,
  entry,
  hop = 0,
  roll = 0,
  land = 0,
  time,
}: PoseInput): CarPose {
  const fly = Math.min(1, Math.max(0, lift));
  const ground = 1 - fly;
  const shotDepth = 1 + SHOT_DEPTH * shot;
  const away = Math.sin(Math.PI * Math.min(1, fly / LIFT_AWAY_END)) ** 2;
  const depth = (1 + LIFT_AWAY * away) * shotDepth;
  // Acelerones en el punto lejano: se acerca y se aleja un poco.
  const pulse = 1 + sway * PULSE * Math.sin((2 * Math.PI * time) / PULSE_MS);
  const scale = ((1 + (CHARGE_SCALE - 1) * smoothstep(LIFT_GROW_FROM, 1, fly)) / depth) * pulse;
  const width = carWidth(w) * scale;
  const height = width * (CAR_BOX.h / CAR_BOX.w);

  // En la carretera: traqueteo de vez en cuando en crucero (no en el aire,
  // volando al pulsarlo, sino al aterrizar) y un temblor fino con la velocidad.
  const jolt = hop > 0 ? 0 : cruiseJolt(time) + JOLT_PX * land * land * joltWave(time);
  const roadY =
    cruiseY(h) + ground * jolt + ground * warp * Math.sin((time / 1000) * 2 * Math.PI * 25);
  // En el aire: del sitio de carga hacia el punto de fuga, con perspectiva.
  const fadeX = w / 2;
  const fadeY = h * HORIZON;
  const airX = fadeX + (side * CHARGE_SIDE * w) / shotDepth;
  const airY = fadeY + (h * CHARGE_Y - fadeY) / shotDepth;
  const path = jCurve(fadeX, roadY, airX, airY, fly);
  // Eslalon en el punto lejano: a un lado y a otro, ladeándose hacia donde va.
  const slalom = (2 * Math.PI * time) / SLALOM_MS;
  // La carga hace vibrar el coche cada vez más; cargado, al pasar el
  // escenario a toda velocidad, se queda quieto.
  const calm = 1 - smoothstep(CHARGE_WARP, STILL_WARP, warp);
  const amp = CHARGE_SHAKE_PX * charge * charge * scale * calm;
  const phase = (time / 1000) * 2 * Math.PI * CHARGE_HZ;
  const x = path.x + amp * Math.sin(phase) + sway * SLALOM_AMP * width * Math.sin(slalom);
  const float =
    FIGURE_AMP * Math.sin(2 * slalom) + FLOAT_AMP * Math.sin((2 * Math.PI * time) / FLOAT_MS);
  const flyY = path.y + amp * Math.sin(1.3 * phase + 1) + sway * width * float;
  // Fuera de la pantalla por abajo, con margen para la estela.
  const belowY = h + height;
  // Vuelo al pulsarlo: sube en vertical, sin cambiar de tamaño.
  const y = belowY + (flyY - belowY) * entry - hop * HOP_HEIGHT * h;

  const tilt =
    (side * (LIFT_BANK * Math.sin(Math.PI * fly) - CHARGE_TILT * fly)) / depth +
    sway * SLALOM_TILT * Math.cos(slalom) +
    roll;
  const glow = 1 + 0.5 * warp + charge;
  // Al final del disparo es casi un punto (escala ~0,05), pero sigue a la vista hasta el destello.
  return { x, y, width, scale, tilt, glow, visible: y - height / 2 < h && scale > 0.02 };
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

/**
 * Margen alrededor del coche para acertarle al pulsarlo (px): en móvil mide
 * unos 44 × 30 px (design.md de coche-volador, decisión 3).
 */
export const HIT_MARGIN = 8;

/**
 * ¿Cae el punto (px de pantalla) sobre el coche? Su caja, más HIT_MARGIN por
 * cada lado, sin contar la inclinación: solo se pulsa en crucero, recto.
 */
export function hitsCar(pose: CarPose, x: number, y: number): boolean {
  const halfW = pose.width / 2 + HIT_MARGIN;
  const halfH = (pose.width * CAR_BOX.h) / CAR_BOX.w / 2 + HIT_MARGIN;
  return pose.visible && Math.abs(x - pose.x) <= halfW && Math.abs(y - pose.y) <= halfH;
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

/** A partir de este carLift ya no hay líneas en las ruedas: el coche está en el aire. */
const LIFT_OFF = 0.25;

/**
 * Estelas finas de las ruedas, solo mientras el coche corre por la autopista
 * (design.md de salto-cargado, decisión 5): una por rueda, hacia el borde inferior siguiendo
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
  const ground = 1 - smoothstep(0, LIFT_OFF, lift);
  const strength = warp * ground * ground;
  if (!pose.visible || entry < 1 || strength < 0.02) return [];
  return WHEELS.map(([bx, by]) => groundLine(pose, w, h, bx, by, strength, strength));
}

/**
 * Línea en el suelo desde una rueda hacia el borde inferior, por la recta que
 * sale del punto de fuga de la autopista (en el horizonte), que recorre la
 * fracción dada de la distancia hasta el borde. Por encima del horizonte, nada.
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
  const reach = y > h * HORIZON ? Math.max(0, h - y) * fraction : 0;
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
 * Velocidad media de caída de una partícula en crucero (px/ms): crece con
 * groundSpeed, como la autopista (design.md de salto-cargado, decisión 2).
 */
export const PARTICLE_VY = 0.02;

/**
 * Estela: nacen en los pilotos según la velocidad, bajan a la velocidad del
 * suelo y se abren (el mundo pasa hacia la cámara) y mueren al acabar su vida (400-700 ms). Modifica y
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
        vy: PARTICLE_VY * (0.7 + 0.6 * random()) * groundSpeed(warp),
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
 * Estela de luz a toda velocidad: el recorrido reciente de cada escape (los
 * bloques rectangulares de encima de los pilotos). Cada punto vive RIBBON_MS
 * y se aleja del punto de fuga como las estrellas (hacia la cámara), cada vez
 * más deprisa cuanto más lejos está: RIBBON_SPREAD de su distancia por ms.
 */
export const RIBBON_MS = 380;
const RIBBON_SPREAD = 0.0015;

export interface RibbonPoint {
  x: number;
  y: number;
  age: number;
}

/**
 * Envejece la estela, la aleja del punto de fuga (from) y, si se da, añade el
 * punto actual del escape. Modifica y devuelve la misma lista.
 */
export function stepRibbon(
  points: RibbonPoint[],
  dtMs: number,
  at: { x: number; y: number } | null,
  from: { x: number; y: number },
): RibbonPoint[] {
  const grow = Math.exp(RIBBON_SPREAD * dtMs);
  for (const point of points) {
    point.age += dtMs;
    point.x = from.x + (point.x - from.x) * grow;
    point.y = from.y + (point.y - from.y) * grow;
  }
  while (points.length > 0 && (points[0]?.age ?? 0) >= RIBBON_MS) points.shift();
  if (at) points.push({ x: at.x, y: at.y, age: 0 });
  return points;
}

/**
 * Chorros de hidrógeno del vuelo al pulsarlo (design.md de coche-volador,
 * decisión 5), según la fase:
 * - girando (roll ≠ 0): solo los del giro, spin. Al empezar, con el signo de
 *   roll, a tope y apagándose hasta ROLL_PUSH: el empujón; luego gira por
 *   inercia; en el último ROLL_PUSH, los contrarios (signo opuesto), cada vez
 *   más fuertes hasta acabar la vuelta: frenan el giro; down 0;
 * - subiendo: down a tope al despegar, apagándose hasta TAKEOFF_HOP: solo es
 *   el empujón, luego sube por inercia;
 * - cayendo: ninguno hasta brakeAt (hopBrakeAt), y a tope por debajo, frenando.
 * (design.md de coche-volador-alto, decisión 2.) hopVelocity en unidades por
 * segundo (getVelocity de motion).
 */
const TAKEOFF_HOP = 0.35;
/** Los chorros del giro se apagan al llegar a un cuarto de vuelta. */
export const ROLL_PUSH = Math.PI / 2;

/**
 * Dónde empieza la frenada de la bajada, en carHop: a HOP_BRAKE_CARS anchos de
 * crucero del suelo, sea cual sea la altura del vuelo, y como mucho a media
 * altura en una ventana muy baja (design.md de coche-volador-alto, decisión 3).
 */
export function hopBrakeAt(w: number, h: number): number {
  return Math.min(0.5, (HOP_BRAKE_CARS * carWidth(w)) / (HOP_HEIGHT * h));
}

export function hopJets(
  hop: number,
  hopVelocity: number,
  roll: number,
  brakeAt: number,
): { down: number; spin: number } {
  if (roll !== 0) {
    const turn = Math.abs(roll);
    const push = 1 - smoothstep(0, ROLL_PUSH, turn);
    const brake = smoothstep(2 * Math.PI - ROLL_PUSH, 2 * Math.PI, turn);
    return { down: 0, spin: Math.sign(roll) * (push - brake) };
  }
  if (hop <= 0) return { down: 0, spin: 0 };
  if (hopVelocity < 0) {
    return { down: 1 - smoothstep(0.8 * brakeAt, brakeAt, hop), spin: 0 };
  }
  return { down: 1 - smoothstep(0, TAKEOFF_HOP, hop), spin: 0 };
}

/** Un chorro: de dónde sale, hacia dónde (vector unitario) y con qué fuerza (0 a 1). */
export interface Jet {
  x: number;
  y: number;
  dx: number;
  dy: number;
  strength: number;
}

/**
 * Los escapes: los dos bloques rectangulares de encima de los pilotos, en
 * unidades de CAR_BOX (medidos en public/delorean.webp). Las estelas salen de
 * su centro y, en vuelo, se encienden enteros.
 */
export const VENTS = [
  { x: 21.5, y: 8.5, w: 15, h: 18 },
  { x: 64, y: 8.5, w: 15, h: 18 },
] as const;

/**
 * Los chorros del vuelo, girados con el coche: hacia abajo bajo cada rueda y,
 * mientras gira, solo dos (el par que lo hace girar en el sentido de spin):
 * hacia abajo bajo la rueda del lado contrario al giro, que lo sube, y hacia
 * arriba desde lo alto del escape del lado del giro, que lo baja. spin > 0
 * gira hacia la derecha (sentido horario).
 */
export function hopJetList(pose: CarPose, down: number, spin: number): Jet[] {
  if (!pose.visible) return [];
  const cos = Math.cos(pose.tilt);
  const sin = Math.sin(pose.tilt);
  /** Chorro en (bx, by) de CAR_BOX hacia (0, ly), en los ejes del coche. */
  const jet = (bx: number, by: number, ly: number, strength: number): Jet => ({
    ...carPoint(pose, bx, by),
    dx: -ly * sin,
    dy: ly * cos,
    strength,
  });
  // Índice 0 a la izquierda, 1 a la derecha.
  const turning = spin > 0 ? 1 : 0;
  const jets: Jet[] = [];
  WHEELS.forEach(([bx, by], i) => {
    const strength = spin !== 0 && i !== turning ? Math.max(down, Math.abs(spin)) : down;
    if (strength > 0) jets.push(jet(bx, by, 1, strength));
  });
  if (spin !== 0) {
    const vent = VENTS[turning];
    jets.push(jet(vent.x + vent.w / 2, vent.y, -1, Math.abs(spin)));
  }
  return jets;
}

export const MAX_VAPOR = 240;
/** Partículas por ms de un chorro a tope. */
const VAPOR_PER_MS = 0.25;
/** Velocidad de salida del vapor (px/ms) y en cuánto tiempo se frena a un tercio. */
const VAPOR_SPEED = 0.25;
const VAPOR_DRAG_MS = 200;
/** Parte de la velocidad hacia abajo que pasa a ir de lado al chocar con el suelo (a ojo). */
const GROUND_SPREAD = 0.8;

/**
 * Vapor de los chorros: sale rápido en la dirección del chorro, un poco
 * abierto, y se frena al envejecer; muere en 300-600 ms. El que llega al
 * suelo (groundY, la línea de las ruedas en reposo) se queda en él y se abre
 * de lado, hacia donde ya iba o al azar (design.md de coche-volador-alto,
 * decisión 5). Modifica y devuelve la misma lista.
 */
export function stepVapor(
  particles: Particle[],
  dtMs: number,
  jets: readonly Jet[],
  groundY: number,
  random: () => number = Math.random,
): Particle[] {
  age(particles, dtMs);
  const drag = Math.exp(-dtMs / VAPOR_DRAG_MS);
  for (const p of particles) {
    if (p.y > groundY) {
      p.y = groundY;
      if (p.vy > 0) {
        const side = p.vx !== 0 ? Math.sign(p.vx) : random() < 0.5 ? -1 : 1;
        p.vx += side * p.vy * GROUND_SPREAD;
        p.vy = 0;
      }
    }
    p.vx *= drag;
    p.vy *= drag;
  }
  for (const jet of jets) {
    const n = VAPOR_PER_MS * jet.strength * dtMs;
    let k = Math.floor(n) + (random() < n % 1 ? 1 : 0);
    while (k-- > 0 && particles.length < MAX_VAPOR) {
      const speed = VAPOR_SPEED * (0.7 + 0.6 * random());
      const spread = (random() - 0.5) * 0.5;
      particles.push({
        x: jet.x,
        y: jet.y,
        vx: (jet.dx - jet.dy * spread) * speed,
        vy: (jet.dy + jet.dx * spread) * speed,
        life: 0,
        max: 300 + random() * 300,
      });
    }
  }
  return particles;
}
