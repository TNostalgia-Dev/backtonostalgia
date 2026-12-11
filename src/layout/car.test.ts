import { describe, expect, it } from 'vitest';
import {
  CAR_BOX,
  carPose,
  cruiseJolt,
  FIRE_FADE_MS,
  fireTracks,
  MAX_FLAMES,
  stepFlames,
  stepHeat,
  JOLT_MS,
  JOLT_PX,
  MAX_PARTICLES,
  newWander,
  stepTrail,
  stepWander,
  WANDER_HALF_H,
  WANDER_DEPTH,
  WANDER_HALF_W,
  WANDER_SPEED,
  WANDER_TURN,
  WANDER_TURN_EASE,
  type Particle,
  type PoseInput,
  type Wander,
  RIBBON_MS,
  stepRibbon,
  trailWarp,
  type RibbonPoint,
  wheelStreaks,
} from './car';
import { HORIZON } from './scene';

const W = 1280;
const H = 800;
const center = { x: 0, y: 0, bank: 0, flown: 0 };
const cruise: PoseInput = {
  w: W,
  h: H,
  warp: 0,
  lift: 0,
  entry: 1,
  vanish: 0,
  wander: center,
  time: 0,
};

/** Azar con semilla (mulberry32), para recorridos repetibles. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Vuela ms milisegundos en fotogramas de 16 ms y devuelve cada posición. */
function fly(ms: number, random: () => number, state: Wander = newWander()) {
  stepWander(state, 16, W, H, 0, random);
  const path: { x: number; y: number; heading: number; bank: number }[] = [];
  for (let t = 0; t < ms; t += 16) {
    stepWander(state, 16, W, H, 1, random);
    path.push({ x: state.x, y: state.y, heading: state.heading, bank: state.bank });
  }
  return path;
}

describe('carPose', () => {
  it('en crucero va centrado, en la autopista y sin inclinarse', () => {
    const pose = carPose(cruise);
    expect(pose.x).toBe(W / 2);
    expect(pose.y).toBeGreaterThan(H * HORIZON);
    expect(pose.y).toBeLessThan(H);
    expect(Math.abs(pose.tilt)).toBeLessThan(0.01);
    expect(pose.visible).toBe(true);
  });

  it('volando se pone hacia el centro de la pantalla y más grande', () => {
    const ground = carPose(cruise);
    const air = carPose({ ...cruise, lift: 1, warp: 1 });
    expect(air.y).toBeCloseTo(H * 0.45, 0);
    expect(air.scale).toBeGreaterThan(ground.scale);
  });

  it('en la carretera el vuelo no lo mueve', () => {
    const pose = carPose({ ...cruise, warp: 1, wander: { ...center, x: 200, y: 40, bank: 1 } });
    expect(Math.abs(pose.x - W / 2)).toBeLessThanOrEqual(2);
  });

  it('volando sigue el vuelo y se inclina hacia el lado al que va', () => {
    const flying = { ...cruise, lift: 1, warp: 1 };
    const right = carPose({ ...flying, wander: { ...center, x: 150, y: -20, bank: 1 } });
    expect(right.x).toBe(W / 2 + 150);
    // En vertical, comprimido por la perspectiva del vuelo.
    expect(right.y).toBeCloseTo(H * 0.45 - 20 * WANDER_DEPTH, 0);
    expect(right.tilt).toBeGreaterThan(0);
    expect(carPose({ ...flying, wander: { ...center, bank: -1 } }).tilt).toBeLessThan(0);
    // Subiendo, recto.
    expect(Math.abs(carPose({ ...flying, wander: { ...center, bank: 0 } }).tilt)).toBeLessThan(
      0.001,
    );
  });

  it('volando se aleja: se hace más pequeño poco a poco, sin desaparecer', () => {
    const at = (flown: number) =>
      carPose({ ...cruise, lift: 1, warp: 1, wander: { ...center, flown } }).scale;
    expect(at(500)).toBeLessThan(at(0));
    expect(at(2000)).toBeLessThan(at(500));
    expect(at(60_000)).toBeGreaterThan(0.5);
    expect(at(60_000)).toBeLessThan(carPose(cruise).scale);
  });

  it('fuera de su sitio queda entero por debajo del borde inferior', () => {
    const pose = carPose({ ...cruise, entry: 0 });
    const height = pose.width * (CAR_BOX.h / CAR_BOX.w);
    expect(pose.y - height / 2).toBeGreaterThanOrEqual(H);
    expect(pose.visible).toBe(false);
  });

  it('al desaparecer se encoge casi a nada y brilla más', () => {
    const pose = carPose({ ...cruise, lift: 1, warp: 1, vanish: 1 });
    expect(pose.scale).toBeLessThan(0.1);
    expect(pose.glow).toBeGreaterThan(carPose(cruise).glow);
  });
});

describe('cruiseJolt', () => {
  /** Un minuto de crucero, fotograma a fotograma. */
  const minute = Array.from({ length: 60_000 / 16 }, (_, i) => cruiseJolt(i * 16));

  it('casi siempre va quieto y, de vez en cuando, traquetea', () => {
    const moving = minute.filter((y) => y !== 0).length / minute.length;
    expect(moving).toBeGreaterThan(0);
    expect(moving).toBeLessThan(0.1);
    expect(Math.max(...minute.map(Math.abs))).toBeLessThanOrEqual(JOLT_PX);
  });

  it('los traqueteos son cortos y no llegan a ritmo fijo', () => {
    const starts: number[] = [];
    let run = 0;
    minute.forEach((y, i) => {
      if (y !== 0 && run === 0) starts.push(i * 16);
      run = y !== 0 ? run + 16 : 0;
      expect(run).toBeLessThanOrEqual(JOLT_MS + 16); // un fotograma de margen
    });
    expect(starts.length).toBeGreaterThan(5);
    const gaps = starts.slice(1).map((t, i) => t - (starts[i] ?? 0));
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(500);
  });

  it('volando no traquetea', () => {
    const at = minute.findIndex((y) => Math.abs(y) > 0.5) * 16;
    const flying = { ...cruise, lift: 1, time: at };
    expect(carPose(flying).y).toBeCloseTo(carPose({ ...flying, time: 0 }).y, 6);
  });
});

describe('wheelStreaks', () => {
  const streaks = (warp: number, lift = 0, entry = 1) =>
    wheelStreaks(carPose({ ...cruise, warp, lift, entry }), W, H, warp, lift, entry);

  it('en crucero no hay estela', () => {
    expect(streaks(0)).toEqual([]);
  });

  it('acelerando por la autopista sale una de cada rueda, hacia abajo y abriéndose', () => {
    const [left, right] = streaks(0.8);
    expect(left?.y2).toBeGreaterThan(left?.y1 ?? Infinity);
    expect(right?.y2).toBeGreaterThan(right?.y1 ?? Infinity);
    // Como las líneas de la autopista: la izquierda se abre a la izquierda.
    expect(left?.x2).toBeLessThan(left?.x1 ?? -Infinity);
    expect(right?.x2).toBeGreaterThan(right?.x1 ?? Infinity);
    expect(left?.y2).toBeLessThanOrEqual(H);
  });

  it('es más larga cuanto más rápido va', () => {
    const slow = streaks(0.3)[0];
    const fast = streaks(0.9)[0];
    expect((fast?.y2 ?? 0) - (fast?.y1 ?? 0)).toBeGreaterThan((slow?.y2 ?? 0) - (slow?.y1 ?? 0));
  });

  it('despegando o entrando por abajo tras el destello no hay estela', () => {
    expect(streaks(1, 1)).toEqual([]);
    expect(streaks(1, 0.9)).toEqual([]);
    expect(streaks(1, 0, 0.5)).toEqual([]);
  });
});

describe('fuego en el suelo tras el destello', () => {
  it('arde mientras el coche entra por abajo y luego se apaga poco a poco', () => {
    let heat = stepHeat(0, 16, 0);
    expect(heat).toBe(1);
    heat = stepHeat(heat, 16, 0.6);
    expect(heat).toBe(1);
    // Ya en su sitio: a mitad del tiempo queda la mitad, y al final nada.
    heat = stepHeat(heat, FIRE_FADE_MS / 2, 1);
    expect(heat).toBeCloseTo(0.5);
    heat = stepHeat(heat, FIRE_FADE_MS / 2, 1);
    expect(heat).toBe(0);
    expect(stepHeat(heat, 16, 1)).toBe(0);
  });

  it('en un salto corto el coche no entra por abajo, así que no hay fuego', () => {
    let heat = 0;
    for (let t = 0; t < 5000; t += 16) heat = stepHeat(heat, 16, 1);
    expect(heat).toBe(0);
  });

  it('deja un surco por rueda, de la rueda al borde inferior, abriéndose', () => {
    const pose = carPose(cruise);
    expect(fireTracks(pose, W, H, 0)).toEqual([]);
    const [left, right] = fireTracks(pose, W, H, 0.7);
    expect(left?.y2).toBeCloseTo(H);
    expect(right?.y2).toBeCloseTo(H);
    expect(left?.x2).toBeLessThan(left?.x1 ?? -Infinity);
    expect(right?.x2).toBeGreaterThan(right?.x1 ?? Infinity);
    expect(left?.strength).toBe(0.7);
  });

  it('con el coche aún fuera de la pantalla no hay surco', () => {
    expect(fireTracks(carPose({ ...cruise, entry: 0 }), W, H, 1)).toEqual([]);
  });

  it('las llamas nacen en los surcos, suben y nunca pasan del máximo', () => {
    const tracks = fireTracks(carPose(cruise), W, H, 1);
    const flames: Particle[] = [];
    stepFlames(flames, 16, 1, tracks, seeded(11));
    expect(flames.length).toBeGreaterThan(0);
    for (const f of flames) {
      expect(f.vy).toBeLessThan(0);
      expect(f.y).toBeGreaterThanOrEqual(tracks[0]?.y1 ?? 0);
      expect(f.y).toBeLessThanOrEqual(H);
    }
    for (let i = 0; i < 200; i++) stepFlames(flames, 16, 1, tracks, seeded(i));
    expect(flames.length).toBeLessThanOrEqual(MAX_FLAMES);
    // Sin calor no nacen más y las que quedan se apagan.
    for (let i = 0; i < 60; i++) stepFlames(flames, 16, 0, [], seeded(i));
    expect(flames).toEqual([]);
  });
});

describe('estela en vuelo', () => {
  it('las partículas del tubo solo salen en la carretera: al despegar se cortan', () => {
    expect(trailWarp(0.8, 0)).toBe(0.8);
    expect(trailWarp(0.8, 0.25)).toBeLessThan(0.8);
    expect(trailWarp(0.8, 0.5)).toBe(0);
    expect(trailWarp(1, 1)).toBe(0);
  });

  it('la estela de luz sigue el recorrido del tubo y se apaga en RIBBON_MS', () => {
    const points: RibbonPoint[] = [];
    stepRibbon(points, 16, { x: 100, y: 300 });
    stepRibbon(points, 16, { x: 110, y: 296 });
    expect(points.map((p) => p.x)).toEqual([100, 110]);
    // Lo que queda atrás deriva hacia abajo, hacia la cámara.
    expect(points[0]?.y).toBeGreaterThan(300);
    for (let t = 0; t < RIBBON_MS; t += 16) stepRibbon(points, 16, null);
    expect(points).toEqual([]);
  });
});

describe('stepWander', () => {
  it('va siempre a la misma velocidad', () => {
    const path = fly(5000, seeded(1));
    const step = (WANDER_SPEED * W * 16) / 1000;
    let previous = { x: 0, y: 0 };
    for (const at of path) {
      expect(Math.hypot(at.x - previous.x, at.y - previous.y)).toBeCloseTo(step, 6);
      previous = at;
    }
  });

  it('gira con suavidad: la curva crece y se suaviza sin tirones', () => {
    const path = fly(10_000, seeded(2));
    const dt = 16 / 1000;
    const turn = (i: number) => {
      const a = path[i - 1]?.heading ?? 0;
      const b = path[i]?.heading ?? 0;
      return Math.atan2(Math.sin(b - a), Math.cos(b - a));
    };
    // Cuánto puede cambiar el giro de un fotograma al siguiente.
    const maxJerk = 2 * WANDER_TURN * dt * (1 - Math.exp(-dt / WANDER_TURN_EASE)) + 1e-9;
    for (let i = 1; i < path.length; i++) {
      expect(Math.abs(turn(i))).toBeLessThanOrEqual(WANDER_TURN * dt + 1e-9);
      if (i > 1) expect(Math.abs(turn(i) - turn(i - 1))).toBeLessThanOrEqual(maxJerk);
    }
  });

  it('la inclinación sigue al rumbo sin saltos', () => {
    const path = fly(10_000, seeded(10));
    for (let i = 1; i < path.length; i++) {
      expect(Math.abs((path[i]?.bank ?? 0) - (path[i - 1]?.bank ?? 0))).toBeLessThan(0.06);
    }
  });

  it('se queda alrededor del centro', () => {
    const radius = (WANDER_SPEED * W) / WANDER_TURN;
    // Más lo que avanza mientras se asienta el giro.
    const lag = WANDER_SPEED * W * WANDER_TURN_EASE;
    for (const seed of [3, 4, 5]) {
      for (const at of fly(60_000, seeded(seed))) {
        expect(Math.abs(at.x)).toBeLessThanOrEqual(WANDER_HALF_W * W + 2 * radius + lag);
        expect(Math.abs(at.y)).toBeLessThanOrEqual(WANDER_HALF_H * H + 2 * radius + lag);
      }
    }
  });

  it('es al azar: no repite un recorrido ni un ritmo fijo', () => {
    // Dos vuelos con distinto azar se separan: de media, a más de 40 px.
    const a = fly(3000, seeded(6));
    const b = fly(3000, seeded(7));
    const apart =
      a.reduce((sum, p, i) => sum + Math.hypot(p.x - (b[i]?.x ?? 0), p.y - (b[i]?.y ?? 0)), 0) /
      a.length;
    expect(apart).toBeGreaterThan(40);
    // Los tiempos entre cruces del centro no son todos iguales, como en un vaivén.
    const path = fly(20_000, seeded(8));
    const crossings: number[] = [];
    for (let i = 1; i < path.length; i++) {
      if ((path[i - 1]?.x ?? 0) * (path[i]?.x ?? 0) < 0) crossings.push(i * 16);
    }
    const gaps = crossings.slice(1).map((t, i) => t - (crossings[i] ?? 0));
    expect(gaps.length).toBeGreaterThan(3);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(200);
  });

  it('nunca va en línea recta: siempre está girando algo', () => {
    const path = fly(10_000, seeded(12));
    const dt = 16 / 1000;
    let straight = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]?.heading ?? 0;
      const b = path[i]?.heading ?? 0;
      if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / dt < 0.05) straight++;
    }
    expect(straight / path.length).toBeLessThan(0.05);
  });

  it('en la carretera vuelve al centro con un rumbo nuevo, casi horizontal', () => {
    const state = newWander();
    fly(2000, seeded(9), state);
    stepWander(state, 16, W, H, 0, () => 0.25);
    expect(state.x).toBe(0);
    expect(state.y).toBe(0);
    // 0.25 < 0.5: hacia la derecha, desviado (0.25 · 2 − 1) · 0.5 rad.
    expect(state.heading).toBeCloseTo(-0.25);
    expect(state.omega).toBe(0);
    expect(state.bank).toBe(0);
  });
});

describe('stepTrail', () => {
  const emitters = [
    { x: 600, y: 600 },
    { x: 680, y: 600 },
  ];

  it('en crucero no nace ninguna partícula', () => {
    expect(stepTrail([], 16, 0, emitters, () => 0.5)).toHaveLength(0);
  });

  it('a toda velocidad nunca pasa del tope', () => {
    const particles: Particle[] = [];
    for (let i = 0; i < 120; i++) stepTrail(particles, 16, 1, emitters, () => 0.99);
    expect(particles.length).toBeGreaterThan(0);
    expect(particles.length).toBeLessThanOrEqual(MAX_PARTICLES);
  });

  it('una partícula desaparece al acabar su vida', () => {
    const particles: Particle[] = [{ x: 0, y: 0, vx: 0, vy: 0.2, life: 0, max: 500 }];
    stepTrail(particles, 499, 0, emitters);
    expect(particles).toHaveLength(1);
    expect(particles[0]?.y).toBeCloseTo(99.8);
    stepTrail(particles, 1, 0, emitters);
    expect(particles).toHaveLength(0);
  });
});
