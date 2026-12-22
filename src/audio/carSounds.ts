// Sonidos del coche (spec game-audio; design.md de sonido-realista-coche,
// decisiones 1 y 2): el salto y el vuelo, como capas sintetizadas (oscilador o
// ruido, filtro, trémolo y curvas) con los tiempos de la animación en scene.ts.
// Todo puro: el motor (engine.ts) solo toca lo que dice aquí.
import {
  ACCEL_MS,
  BRAKE_MS,
  CHARGE_MS,
  FLASH_IN_MS,
  HOP_CUT_MS,
  HOP_DOWN_MS,
  HOP_ROLL_MS,
  HOP_UP_MS,
  LIFT_MS,
  LIFT_START_MS,
  warpDuration,
} from '../layout/scene';

/** Puntos [t, valor] con t en s desde el inicio del sonido, unidos por rampas lineales. */
export type Curve = readonly (readonly [t: number, value: number])[];

export interface Layer {
  source: 'noise' | OscillatorType;
  /** Empieza y acaba (s desde el inicio del sonido). */
  at: number;
  until: number;
  /** Volumen (0-1). Empieza y acaba en 0, para que no haya clics. */
  gain: Curve;
  /** Hz del oscilador (no en ruido). */
  freq?: Curve;
  filter?: { type: 'lowpass' | 'highpass' | 'bandpass'; q?: number; freq: Curve };
  /** Trémolo: el volumen baja hasta 1 − 2·depth (depth ≤ 0,5) hz veces por segundo. */
  tremolo?: { hz: number; depth: number };
  /** Cuánto manda al eco común (0-1). */
  echo?: number;
}

/** Lo que tarda en callarse un sonido del coche cuando empieza otro: lo que tarda el vuelo en volver al suelo. */
export const CAR_CUT_S = HOP_CUT_MS / 1000;

const s = (ms: number) => ms / 1000;

/** Estallido del destello: golpe grave que cae y ruido que se oscurece hasta acabar la frenada. */
function boom(at: number): Layer[] {
  const end = at + s(BRAKE_MS);
  return [
    {
      source: 'sine',
      at,
      until: at + 0.6,
      freq: [
        [at, 90],
        [at + 0.6, 30],
      ],
      gain: [
        [at, 0],
        [at + 0.005, 1],
        [at + 0.6, 0],
      ],
    },
    {
      source: 'noise',
      at,
      until: end,
      filter: {
        type: 'lowpass',
        freq: [
          [at, 5000],
          [end, 150],
        ],
      },
      gain: [
        [at, 0],
        [at + 0.01, 0.8],
        [at + 0.3, 0.35],
        [end, 0],
      ],
    },
  ];
}

/** Propulsores: rugido grave y siseo agudo, de from a to, a tope en peak. */
function thrusters(from: number, peak: number, to: number, loud: number): Layer[] {
  return [
    {
      source: 'noise',
      at: from,
      until: to,
      filter: {
        type: 'lowpass',
        freq: [
          [from, 250],
          [peak, 1100],
          [to, 400],
        ],
      },
      gain: [
        [from, 0],
        [peak, loud],
        [to, 0],
      ],
    },
    {
      source: 'noise',
      at: from,
      until: to,
      filter: { type: 'bandpass', q: 0.8, freq: [[from, 3200]] },
      gain: [
        [from, 0],
        [peak, loud * 0.35],
        [to, 0],
      ],
    },
  ];
}

/** Viento: ruido con un filtro de banda que sube (y baja) con la velocidad. */
function wind(points: Curve, gain: Curve): Layer {
  const first = points[0]?.[0] ?? 0;
  const last = points.at(-1)?.[0] ?? 0;
  return {
    source: 'noise',
    at: first,
    until: last,
    filter: { type: 'bandpass', q: 1.2, freq: points },
    gain,
  };
}

/**
 * El salto (runWarp): el motor sube de vueltas en el arranque, rugen los
 * propulsores en el despegue, zumba y chisporrotea en la carga, silba el
 * túnel mientras dura el viaje (más cuantos más años), estalla con el
 * destello y todo se apaga en la frenada. Con movimiento reducido no hay
 * animación: solo el estallido.
 */
export function travelScore(years: number, reducedMotion: boolean): Layer[] {
  if (reducedMotion) return boom(0);
  const lift = s(LIFT_START_MS);
  const charge = s(LIFT_START_MS + LIFT_MS);
  const shot = charge + s(CHARGE_MS);
  const flash = s(warpDuration(years) + FLASH_IN_MS);
  const end = flash + s(BRAKE_MS);
  const revs: Curve = [
    [0, 45],
    [s(ACCEL_MS), 110],
    [shot, 120],
    [flash, 170],
    [end, 50],
  ];
  const detuned = revs.map(([t, hz]) => [t, hz * 1.012] as const);
  const sub = revs.map(([t, hz]) => [t, hz / 2] as const);
  const engineGain = (loud: number): Curve => [
    [0, 0],
    [0.15, loud * 0.7],
    [s(ACCEL_MS), loud],
    [flash, loud],
    [flash + 0.05, loud * 0.5],
    [end, 0],
  ];
  const engineFilter = {
    type: 'lowpass',
    q: 2,
    freq: [
      [0, 300],
      [s(ACCEL_MS), 900],
      [flash, 1400],
      [end, 250],
    ],
  } as const;
  const motor = (source: OscillatorType, freq: Curve, loud: number): Layer => ({
    source,
    at: 0,
    until: end,
    freq,
    filter: engineFilter,
    tremolo: { hz: 18, depth: 0.15 },
    gain: engineGain(loud),
  });
  const buzzEnd = flash + 0.05;
  return [
    motor('sawtooth', revs, 0.3),
    motor('sawtooth', detuned, 0.3),
    motor('square', sub, 0.2),
    ...thrusters(lift, lift + 0.25, shot + 0.4, 0.5),
    // Carga: zumbido eléctrico que vibra como el coche.
    {
      source: 'sawtooth',
      at: charge,
      until: buzzEnd,
      freq: [
        [charge, 60],
        [shot, 120],
        [flash, 140],
      ],
      filter: { type: 'lowpass', freq: [[charge, 1500]] },
      tremolo: { hz: 30, depth: 0.4 },
      gain: [
        [charge, 0],
        [shot, 0.25],
        [shot + 0.3, 0.12],
        [flash, 0.12],
        [buzzEnd, 0],
      ],
    },
    // Zumbido de energía grave que sube hasta el destello: dos voces que
    // laten entre sí y ondulan despacio (sustituye al chisporroteo agudo, que
    // sonaba a maracas).
    ...[1, 1.01].map((k): Layer => ({
      source: 'triangle',
      at: charge,
      until: buzzEnd,
      freq: [
        [charge, 55 * k],
        [shot, 110 * k],
        [flash, 220 * k],
      ],
      filter: { type: 'lowpass', freq: [[charge, 900]] },
      tremolo: { hz: 6, depth: 0.3 },
      gain: [
        [charge, 0],
        [shot, 0.3],
        [flash, 0.35],
        [buzzEnd, 0],
      ],
    })),
    // Túnel: más largo cuanto más se retrocede.
    wind(
      [
        [shot, 400],
        [flash, 3000],
        [end, 300],
      ],
      [
        [shot, 0],
        [shot + 0.3, 0.45],
        [flash, 0.6],
        [flash + 0.1, 0.35],
        [end, 0],
      ],
    ),
    ...boom(flash),
  ];
}

/**
 * El vuelo al pulsar el coche (runHop): propulsores al despegar, viento en la
 * vuelta, chorros que frenan desde brakeAt (en carHop) hasta el suelo y un
 * golpe con traqueteo al aterrizar.
 */
export function hopScore(brakeAt: number): Layer[] {
  const top = s(HOP_UP_MS);
  const roll = s(HOP_UP_MS - HOP_ROLL_MS);
  const ground = s(HOP_UP_MS + HOP_DOWN_MS);
  const brake = s(HOP_UP_MS + HOP_DOWN_MS * (1 - brakeAt));
  const thud = (at: number, until: number, loud: number): Layer => ({
    source: 'noise',
    at,
    until,
    filter: { type: 'lowpass', freq: [[at, 900]] },
    gain: [
      [at, 0],
      [at + 0.005, loud],
      [until, 0],
    ],
  });
  return [
    ...thrusters(0, 0.03, 0.7, 0.55),
    wind(
      [
        [roll, 500],
        [roll + 0.4, 2200],
        [top, 600],
      ],
      [
        [roll, 0],
        [roll + 0.4, 0.35],
        [top, 0],
      ],
    ),
    ...thrusters(brake, brake + (ground - brake) * 0.1, ground + 0.08, 0.45),
    {
      source: 'sine',
      at: ground,
      until: ground + 0.2,
      freq: [
        [ground, 120],
        [ground + 0.15, 45],
      ],
      gain: [
        [ground, 0],
        [ground + 0.005, 0.9],
        [ground + 0.2, 0],
      ],
    },
    thud(ground, ground + 0.12, 0.5),
    // Traqueteo: un segundo golpe, más flojo.
    thud(ground + 0.1, ground + 0.18, 0.2),
  ];
}
