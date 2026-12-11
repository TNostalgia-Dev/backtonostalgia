// Velocidad del escenario (design.md de juego-vivo, decisión 2): 0 en crucero,
// 1 a toda velocidad. La anima la partida y la leen Starfield y NeonRoad en cada
// fotograma, sin rerenderizar React. Global como STARS: no hace falta Provider.
// flash es el destello con el que acaba el salto (lo pinta Layout).
// El coche (DeLorean.tsx) y el temblor del fondo también los anima runWarp
// (design.md de delorean-viajero, decisión 2): el coche tiene que saber desde
// el principio si el salto acaba en vuelo, y eso warp solo no lo dice.
import { animate, motionValue } from 'motion/react';
import { prefersReducedMotion } from '../game/travel';

/** Horizonte de la autopista (ocupa el 36vh inferior), en fracción del alto: el cielo queda encima. */
export const HORIZON = 0.64;

export const warp = motionValue(0);
export const flash = motionValue(0);

/** Coche: 0 en la carretera, 1 volando en el centro de la pantalla. */
export const carLift = motionValue(0);
/** Coche: 1 en su sitio, 0 fuera de la pantalla por abajo (de ahí vuelve a entrar). */
export const carEntry = motionValue(1);
/** Coche: de 0 a 1 mientras se encoge hacia su centro en el destello. */
export const carVanish = motionValue(0);
/** Fuerza del temblor del fondo, en px; decae hasta 0. */
export const shake = motionValue(0);
/** Desplazamiento de la capa de fondo (.scene): al azar, nunca mayor que shake. */
export const sceneX = motionValue(0);
export const sceneY = motionValue(0);

/** Tiempo que tarda la cuadrícula de NeonRoad en avanzar una fila, en crucero. */
export const PERIOD_MS = 2400;
/** A toda velocidad (warp = 1) la cuadrícula va tantas veces más rápido. */
const WARP_BOOST = 14;

/** Fase (0-1) tras dt ms a la velocidad warp: acumula, para que acelerar no salte. */
export function roadPhase(phase: number, dtMs: number, warpValue: number): number {
  return (phase + (dtMs / PERIOD_MS) * (1 + warpValue * WARP_BOOST)) % 1;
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

/** Aceleración, siempre igual: de crucero a la velocidad máxima. */
const ACCEL_MS = 1600;
/** Tramo en estelas a toda velocidad: proporcional a los años que se retroceden. */
const MIN_CRUISE_MS = 500;
const MAX_CRUISE_MS = 3800;
const MS_PER_YEAR = 75;

/** Aceleración más tramo a toda velocidad (sin el destello ni la frenada). */
export function warpDuration(years: number): number {
  return ACCEL_MS + Math.min(MAX_CRUISE_MS, MIN_CRUISE_MS + MS_PER_YEAR * Math.max(0, years));
}

/** Velocidad máxima: un salto corto se queda en estelas; uno de 25 años o más entra del todo en el túnel. */
export function warpPeak(years: number): number {
  return 0.35 + 0.65 * Math.min(1, Math.max(0, years) / 25);
}

/**
 * Fuerza del destello del pico (0-1): solo lo hay si la autopista se ha ido
 * apagando por la velocidad, y tanto más cuanto más apagada está.
 */
export function flashStrength(years: number): number {
  const strength = 1 - roadOpacity(warpPeak(years));
  return strength < 0.05 ? 0 : strength;
}

/** Salto largo: el que apaga la autopista y acaba en destello; en él vuela el coche. */
export function isLongJump(years: number): boolean {
  return flashStrength(years) > 0;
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

/** Temblor en el destello de un salto largo y al acabar uno corto. */
const SHAKE_FLASH = { px: 6, ms: 800 };
const SHAKE_SETTLE = { px: 3, ms: 250 };

export const FLASH_IN_MS = 90;
const FLASH_OUT_MS = 350;
/** Frenada tras el pico: la velocidad baja deprisa y se posa suave en crucero. */
export const BRAKE_MS = 1000;
const BRAKE_EASE = [0.15, 0.6, 0.35, 1] as const;

/** Lo que tarda runWarp en resolverse: aceleración, destello (si lo hay) y frenada. */
export function warpTotal(years: number): number {
  return warpDuration(years) + (flashStrength(years) > 0 ? FLASH_IN_MS : 0) + BRAKE_MS;
}

/** Aceleración: empieza lento y acaba a toda velocidad (ease-in). */
const WARP_EASE = [0.5, 0, 0.75, 0] as const;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });

/** Momento de impacto del salto, para vibrar: el destello o el final de un salto corto. */
export type Impact = 'flash' | 'settle';

export interface WarpOptions {
  /** Al empezar la frenada (ahí llega la época de destino en el último salto). */
  onBrake?: () => void;
  /** En el destello de un salto largo o al acabar uno corto, a la vez que el temblor. */
  onImpact?: (impact: Impact) => void;
}

/**
 * El salto: el escenario acelera hasta su velocidad máxima, destella si ha
 * llegado al túnel y frena poco a poco hasta crucero (la autopista vuelve
 * sola al bajar la velocidad). En un salto largo el coche despega mientras
 * acelera, se encoge y desaparece en el destello y vuelve a entrar por abajo
 * durante la frenada; en uno corto se queda en la carretera y el fondo tiembla
 * un poco al acabar. Termina con temporizadores (no con la animación) para que
 * el reloj de los tests lo mande. Con movimiento reducido no hay salto.
 */
export async function runWarp(years: number, options: WarpOptions = {}): Promise<void> {
  if (prefersReducedMotion()) return;
  const { onBrake, onImpact } = options;
  const peak = warpPeak(years);
  const strength = flashStrength(years);
  const long = isLongJump(years);
  animate(warp, peak, { duration: ACCEL_MS / 1000, ease: WARP_EASE });
  if (long) animate(carLift, 1, { duration: ACCEL_MS / 1000, ease: 'easeInOut' });
  await sleep(ACCEL_MS);
  await sleep(warpDuration(years) - ACCEL_MS);
  if (strength > 0) {
    animate(flash, strength, { duration: FLASH_IN_MS / 1000, ease: 'easeIn' });
    if (long) animate(carVanish, 1, { duration: FLASH_IN_MS / 1000, ease: 'easeIn' });
    await sleep(FLASH_IN_MS);
    animate(flash, 0, { duration: FLASH_OUT_MS / 1000, ease: 'easeOut' });
  }
  if (long) {
    // El coche desaparece en el destello y vuelve a entrar por abajo al frenar.
    carLift.jump(0);
    carEntry.jump(0);
    carVanish.jump(0);
    shakeScene(SHAKE_FLASH.px, SHAKE_FLASH.ms);
    onImpact?.('flash');
    animate(carEntry, 1, { duration: BRAKE_MS / 1000, ease: 'easeOut' });
  }
  onBrake?.();
  animate(warp, 0, { duration: BRAKE_MS / 1000, ease: BRAKE_EASE });
  await sleep(BRAKE_MS);
  if (long) {
    carEntry.jump(1);
  } else {
    shakeScene(SHAKE_SETTLE.px, SHAKE_SETTLE.ms);
    onImpact?.('settle');
  }
}
