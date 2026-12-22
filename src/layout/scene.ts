// Velocidad del escenario (design.md de juego-vivo, decisión 2): 0 en crucero,
// 1 a toda velocidad. La anima la partida y la leen Starfield y NeonRoad en cada
// fotograma, sin rerenderizar React. Global como STARS: no hace falta Provider.
// flash es el destello con el que acaba el salto (lo pinta Layout).
// El coche (DeLorean.tsx) y el temblor del fondo también los anima runWarp,
// cada fase con su propio valor (design.md de salto-cargado, decisión 1).
import { animate, motionValue } from 'motion/react';
import { prefersReducedMotion } from '../game/travel';

/** Horizonte de la autopista (ocupa el 36vh inferior), en fracción del alto: el cielo queda encima. */
export const HORIZON = 0.64;

export const warp = motionValue(0);
export const flash = motionValue(0);

/** Coche: 0 en la carretera, 1 en su sitio de carga (más cerca de la cámara, a un lado), por una curva en J. */
export const carLift = motionValue(0);
/** Coche: de 0 a 1 mientras carga el salto, vibrando cada vez más. */
export const carCharge = motionValue(0);
/**
 * Coche: cuánto se ha ido hacia el punto de fuga. SHOT_HOLD en el viaje (un
 * punto lejano pero visible) y 1 al acabar el disparo, en el destello.
 */
export const carShot = motionValue(0);
/** Coche: de 0 a 1, cuánto se mece (eslalon y acelerones) en su punto lejano durante el viaje. */
export const carSway = motionValue(0);
/** Coche: lado del sitio de carga, -1 (izquierda) o 1 (derecha). */
export const carSide = motionValue(1);
/** Coche: 1 en su sitio, 0 fuera de la pantalla por abajo (de ahí vuelve a entrar). */
export const carEntry = motionValue(1);
/**
 * Vuelo al pulsar el coche (design.md de coche-volador): altura, de 0 en la
 * carretera a 1 a HOP_HEIGHT del alto de la ventana por encima; giro en radianes,
 * que se suma a la inclinación; y traqueteo del aterrizaje, de 1 a 0.
 */
export const carHop = motionValue(0);
export const carRoll = motionValue(0);
export const carLand = motionValue(0);
/** Fuerza del temblor del fondo, en px; decae hasta 0. */
export const shake = motionValue(0);
/** Desplazamiento de la capa de fondo (.scene): al azar, nunca mayor que shake. */
export const sceneX = motionValue(0);
export const sceneY = motionValue(0);

/** Separación entre las filas de la cuadrícula de NeonRoad en su borde inferior, en px. */
export const ROAD_ROW = 28;
/** Tiempo que tarda la cuadrícula de NeonRoad en avanzar una fila, en crucero. */
export const PERIOD_MS = 2400;
/**
 * A toda velocidad (warp = 1) la cuadrícula va tantas veces más rápido. Con
 * este valor, el borde inferior de la autopista corre como las estrellas que
 * pasan a su altura (sky.ts).
 */
const WARP_BOOST = 60;

/**
 * Velocidad del suelo respecto a crucero: la de la autopista y la de la estela
 * del coche, para que todo lo que corre vaya a la misma velocidad.
 */
export function groundSpeed(warpValue: number): number {
  return 1 + warpValue * WARP_BOOST;
}

/** Fase (0-1) tras dt ms a la velocidad warp: acumula, para que acelerar no salte. */
export function roadPhase(phase: number, dtMs: number, warpValue: number): number {
  return (phase + (dtMs / PERIOD_MS) * groundSpeed(warpValue)) % 1;
}

/** Interpolación suave de 0 (x ≤ a) a 1 (x ≥ b). */
export function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Con velocidad, la autopista se retira y deja sitio a las estelas del túnel. */
export const TUNNEL_FROM = 0.6;
export const TUNNEL_FULL = 0.9;
export function roadOpacity(warpValue: number): number {
  return 1 - smoothstep(TUNNEL_FROM, TUNNEL_FULL, warpValue);
}

/**
 * El salto (design.md de salto-cargado, decisión 1): arranque por la
 * carretera hasta CHARGE_WARP, despegue en J (empieza durante el arranque), carga a esa velocidad y
 * viaje a toda velocidad, que dura según los años y acaba con el disparo al
 * horizonte.
 */
export const ACCEL_MS = 1600;
/**
 * El despegue empieza aquí, con el coche ya lanzado por la carretera (al 80 %
 * de la velocidad del arranque), y dura LIFT_MS.
 */
export const LIFT_START_MS = 1400;
export const LIFT_MS = 1000;
/**
 * Despegue: arranca sin tirón, hace la mitad del recorrido en un tercio del
 * tiempo y frena despacio hasta posarse en su sitio.
 */
const LIFT_EASE = [0.35, 0.1, 0.25, 1] as const;
export const CHARGE_MS = 500;
/** En el punto lejano, el eslalon se apaga en este tiempo antes del disparo. */
const SWAY_OUT_MS = 300;
/**
 * Viaje: el coche se aleja de su sitio de carga hasta carShot = SHOT_HOLD
 * (escala ≈ 0,5 de la de carga) en HOLD_MS, y se queda ahí.
 */
export const SHOT_HOLD = 0.075;
const HOLD_MS = 600;
/** Disparo al horizonte: empieza tanto antes del destello y acaba con él. */
export const DASH_MS = 400;
/** Velocidad del arranque y de la carga: por debajo de TUNNEL_FROM, la autopista sigue. */
export const CHARGE_WARP = 0.5;
/** El disparo pasa a toda velocidad en este tiempo. */
const SHOT_MS = 300;
/** Viaje y disparo: proporcional a los años que se retroceden. */
const MIN_SHOT_MS = 500;
const MAX_SHOT_MS = 3800;
const MS_PER_YEAR = 75;

/** Del principio del salto al destello. */
export function warpDuration(years: number): number {
  return (
    LIFT_START_MS +
    LIFT_MS +
    CHARGE_MS +
    Math.min(MAX_SHOT_MS, MIN_SHOT_MS + MS_PER_YEAR * Math.max(0, years))
  );
}

/** Desplazamiento al azar de ±strength px. */
export function shakeOffset(strength: number, random: () => number = Math.random): number {
  return (random() * 2 - 1) * strength;
}

let shakeRandom: () => number = Math.random;
shake.on('change', (strength) => {
  sceneX.set(shakeOffset(strength, shakeRandom));
  sceneY.set(shakeOffset(strength, shakeRandom));
});

/**
 * Temblor del fondo: empieza en amplitudePx y se apaga en ms. Termina con un
 * temporizador (no con la animación), como runWarp, para que el reloj de los
 * tests lo mande.
 */
export function shakeScene(amplitudePx: number, ms: number, random: () => number = Math.random) {
  shakeRandom = random;
  animate(shake, [amplitudePx, 0], { duration: ms / 1000, ease: 'easeOut' });
  window.setTimeout(() => {
    shake.jump(0);
  }, ms);
}

/** Temblor en el destello. */
const SHAKE_FLASH = { px: 6, ms: 800 };

export const FLASH_IN_MS = 90;
const FLASH_OUT_MS = 350;
/** Frenada tras el pico: la velocidad baja deprisa y se posa suave en crucero. */
export const BRAKE_MS = 1000;
const BRAKE_EASE = [0.15, 0.6, 0.35, 1] as const;

/** Lo que tarda runWarp en resolverse: el salto, el destello y la frenada. */
export function warpTotal(years: number): number {
  return warpDuration(years) + FLASH_IN_MS + BRAKE_MS;
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });

export interface WarpOptions {
  /** Al empezar la frenada (ahí llega la época de destino en el último salto). */
  onBrake?: () => void;
  /** En el destello, a la vez que el temblor. */
  onImpact?: () => void;
}

/**
 * El salto, igual para todos: el coche arranca por la carretera mientras el
 * escenario acelera, despega en J a su sitio de carga (un lado al azar) y
 * carga a esa velocidad; cargado, el escenario pasa a toda velocidad y el
 * coche se aleja a un punto lejano y se mece ahí (eslalon y acelerones) hasta
 * que, justo antes del destello, sale disparado al horizonte. En el destello desaparece, el fondo tiembla y el
 * coche vuelve a entrar por abajo frenando con la misma curva que el
 * escenario. Termina con temporizadores (no con la animación) para que el
 * reloj de los tests lo mande. Con movimiento reducido no hay salto.
 */
export async function runWarp(
  years: number,
  options: WarpOptions = {},
  random: () => number = Math.random,
): Promise<void> {
  if (prefersReducedMotion()) return;
  // Si el coche está volando, vuelve a la carretera mientras arranca: el
  // salto no espera (design.md de coche-volador, decisión 4).
  warping = true;
  landCar();
  try {
    await jump(years, options, random);
  } finally {
    warping = false;
  }
}

async function jump(years: number, options: WarpOptions, random: () => number) {
  const { onBrake, onImpact } = options;
  // Viaje a toda velocidad más el disparo.
  const shotMs = warpDuration(years) - LIFT_START_MS - LIFT_MS - CHARGE_MS;
  const travelMs = shotMs - DASH_MS;
  const swayOutMs = Math.min(SWAY_OUT_MS, travelMs);
  carSide.jump(random() < 0.5 ? -1 : 1);
  // Aceleración: coge velocidad poco a poco y se nota desde el principio.
  animate(warp, CHARGE_WARP, { duration: ACCEL_MS / 1000, ease: 'easeIn' });
  await sleep(LIFT_START_MS);
  animate(carLift, 1, { duration: LIFT_MS / 1000, ease: LIFT_EASE });
  await sleep(LIFT_MS);
  animate(carCharge, 1, { duration: CHARGE_MS / 1000, ease: 'easeIn' });
  await sleep(CHARGE_MS);
  animate(warp, 1, { duration: SHOT_MS / 1000, ease: 'easeOut' });
  animate(carShot, SHOT_HOLD, { duration: HOLD_MS / 1000, ease: 'easeOut' });
  animate(carSway, 1, { duration: HOLD_MS / 1000, ease: 'easeInOut' });
  await sleep(travelMs - swayOutMs);
  // El eslalon se apaga antes del disparo, para que vaya recto al horizonte.
  animate(carSway, 0, { duration: swayOutMs / 1000, ease: 'easeInOut' });
  await sleep(swayOutMs);
  animate(carShot, 1, { duration: (DASH_MS + FLASH_IN_MS) / 1000, ease: 'easeIn' });
  await sleep(DASH_MS);
  animate(flash, 1, { duration: FLASH_IN_MS / 1000, ease: 'easeIn' });
  await sleep(FLASH_IN_MS);
  animate(flash, 0, { duration: FLASH_OUT_MS / 1000, ease: 'easeOut' });
  // El coche desaparece en el destello y vuelve a entrar por abajo al frenar.
  for (const value of [carLift, carCharge, carShot, carSway, carEntry]) value.jump(0);
  shakeScene(SHAKE_FLASH.px, SHAKE_FLASH.ms);
  onImpact?.();
  onBrake?.();
  animate(warp, 0, { duration: BRAKE_MS / 1000, ease: BRAKE_EASE });
  animate(carEntry, 1, { duration: BRAKE_MS / 1000, ease: BRAKE_EASE });
  await sleep(BRAKE_MS);
  carEntry.jump(1);
}

/**
 * Vuelo al pulsar el coche (design.md de coche-volador, decisión 1, y de
 * coche-volador-alto, decisiones 1 y 2): sube HOP_HEIGHT del alto de la
 * ventana en HOP_UP_MS y, en sus últimos HOP_ROLL_MS, da una vuelta entera que
 * acaba arriba; cae en HOP_DOWN_MS, frenando al final, y traquetea LAND_MS al
 * tocar el suelo. En la portada no llega al texto de encima del coche.
 */
export const HOP_HEIGHT = 0.17;
export const HOP_UP_MS = 1500;
export const HOP_ROLL_MS = 800;
export const HOP_DOWN_MS = 1100;
/** Lo que tarda en volver a la carretera si empieza un salto en pleno vuelo. */
export const HOP_CUT_MS = 200;
/** Traqueteo del aterrizaje: como el de crucero (JOLT_MS en car.ts). */
export const LAND_MS = 220;
const TURN = 2 * Math.PI;
/**
 * La bajada: desde lo más alto, donde se para, cae cada vez más deprisa y, a
 * HOP_BRAKE_CARS anchos de crucero del suelo, frena con los chorros hasta él
 * (design.md de coche-volador-alto, decisión 3). En carHop, ese punto es el
 * brakeAt de runHop: lo da hopBrakeAt en car.ts, que conoce la ventana.
 */
export const HOP_BRAKE_CARS = 0.8;
/**
 * Curvas del vuelo (design.md de coche-volador-alto, decisión 2): sube como
 * tras un empujón, rápido al principio y frenando hasta pararse arriba; cae
 * al revés, cada vez más deprisa, hasta que frenan los chorros.
 */
const cubicOut = (t: number) => 1 - (1 - t) ** 3;
const cubicIn = (t: number) => t ** 3;

/** Hay un salto en marcha: no se vuela. */
let warping = false;
/** Hay un vuelo en marcha: los toques no hacen nada. */
let flying = false;
/** Sube con cada vuelo y cada corte: los pasos pendientes de un vuelo cortado no hacen nada. */
let hopRun = 0;
let hopControls: ReturnType<typeof animate>[] = [];

/** ¿Volaría el coche al pulsarlo? No en un salto, en pleno vuelo ni con movimiento reducido. */
export function hopReady(): boolean {
  return !warping && !flying && !prefersReducedMotion();
}

/**
 * El vuelo entero, si hopReady(). La bajada frena desde brakeAt (en carHop):
 * los dos tramos tienen la misma proporción altura/tiempo y curvas simétricas
 * (cubicIn y cubicOut), así que la velocidad no da saltos entre uno y otro.
 */
export async function runHop(brakeAt: number, random: () => number = Math.random): Promise<void> {
  if (!hopReady()) return;
  flying = true;
  const run = ++hopRun;
  const step = async (ms: number, ...controls: ReturnType<typeof animate>[]) => {
    hopControls = controls;
    await sleep(ms);
    return run === hopRun;
  };
  const dir = random() < 0.5 ? -1 : 1;
  const up = animate(carHop, 1, { duration: HOP_UP_MS / 1000, ease: cubicOut });
  if (!(await step(HOP_UP_MS - HOP_ROLL_MS, up))) return;
  const roll = animate(carRoll, dir * TURN, { duration: HOP_ROLL_MS / 1000, ease: 'easeInOut' });
  if (!(await step(HOP_ROLL_MS, up, roll))) return;
  carRoll.jump(0);
  const down = animate(carHop, [1, brakeAt, 0], {
    duration: HOP_DOWN_MS / 1000,
    times: [0, 1 - brakeAt, 1],
    ease: [cubicIn, cubicOut],
  });
  if (!(await step(HOP_DOWN_MS, down))) return;
  carHop.jump(0);
  carLand.jump(1);
  if (!(await step(LAND_MS, animate(carLand, 0, { duration: LAND_MS / 1000, ease: 'linear' }))))
    return;
  carLand.jump(0);
  flying = false;
}

/** Corta el vuelo: el coche vuelve a la carretera en HOP_CUT_MS, a la vuelta entera más cercana. */
function landCar() {
  hopRun++;
  flying = false;
  hopControls.forEach((c) => {
    c.stop();
  });
  hopControls = [];
  carLand.jump(0);
  if (carHop.get() === 0 && carRoll.get() === 0) return;
  const cut = { duration: HOP_CUT_MS / 1000, ease: 'easeOut' } as const;
  animate(carHop, 0, cut);
  animate(carRoll, Math.round(carRoll.get() / TURN) * TURN, cut);
  window.setTimeout(() => {
    carHop.jump(0);
    carRoll.jump(0);
  }, HOP_CUT_MS);
}

/** Vuelo y salto en reposo, sin nada pendiente (para los tests). */
export function resetHop() {
  landCar();
  warping = false;
  carHop.jump(0);
  carRoll.jump(0);
}
