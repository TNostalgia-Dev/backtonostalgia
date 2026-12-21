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
