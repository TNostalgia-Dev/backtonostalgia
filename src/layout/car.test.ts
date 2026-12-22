import { describe, expect, it } from 'vitest';
import {
  CAR_BOX,
  carPose,
  carWidth,
  cruiseBox,
  cruiseJolt,
  HIT_MARGIN,
  hitsCar,
  carPoint,
  hopJetList,
  hopBrakeAt,
  hopJets,
  VENTS,
  WHEELS,
  MAX_VAPOR,
  ROLL_PUSH,
  stepVapor,
  FIRE_FADE_MS,
  fireTracks,
  MAX_FLAMES,
  stepFlames,
  stepHeat,
  JOLT_MS,
  JOLT_PX,
  MAX_PARTICLES,
  CHARGE_SHAKE_PX,
  PARTICLE_VY,
  stepTrail,
  type Particle,
  type PoseInput,
  RIBBON_MS,
  STILL_WARP,
  stepRibbon,
  trailWarp,
  type RibbonPoint,
  wheelStreaks,
} from './car';
import { groundSpeed, HOP_HEIGHT, HORIZON, SHOT_HOLD } from './scene';

const W = 1280;
const H = 800;
const cruise: PoseInput = {
  w: W,
  h: H,
  warp: 0,
  lift: 0,
  charge: 0,
  shot: 0,
  sway: 0,
  side: 1,
  entry: 1,
  time: 0,
};
/** Ya en su sitio de carga, a la velocidad de la carga. */
const aloft: PoseInput = { ...cruise, warp: 0.5, lift: 1 };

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

describe('carPose', () => {
  it('en crucero va centrado, en la autopista y sin inclinarse', () => {
    const pose = carPose(cruise);
    expect(pose.x).toBe(W / 2);
    expect(pose.y).toBeGreaterThan(H * HORIZON);
    expect(pose.y).toBeLessThan(H);
    expect(Math.abs(pose.tilt)).toBeLessThan(0.01);
    expect(pose.visible).toBe(true);
  });

  it('al despegar se pone a un lado, más cerca de la cámara e inclinado hacia el centro', () => {
    const ground = carPose(cruise);
    const right = carPose(aloft);
    const left = carPose({ ...aloft, side: -1 });
    expect(right.x).toBeGreaterThan(W / 2 + 0.1 * W);
    expect(left.x).toBeLessThan(W / 2 - 0.1 * W);
    expect(right.y).toBeLessThan(ground.y);
    expect(right.scale).toBeGreaterThan(1.4);
    expect(right.tilt).toBeLessThan(0);
    expect(left.tilt).toBeGreaterThan(0);
    // Entero dentro de la pantalla, también en un móvil.
    for (const [w, h] of [
      [W, H],
      [360, 640],
    ] as const) {
      for (const side of [-1, 1]) {
        const pose = carPose({ ...aloft, w, h, side });
        expect(pose.x - pose.width / 2).toBeGreaterThan(0);
        expect(pose.x + pose.width / 2).toBeLessThan(w);
      }
    }
  });

  it('al cargar vibra cada vez más, sin pasar del máximo', () => {
    const still = carPose(aloft);
    const swing = (charge: number) =>
      Math.max(
        ...Array.from({ length: 200 }, (_, i) => {
          const pose = carPose({ ...aloft, charge, time: i * 7 });
          return Math.hypot(pose.x - still.x, pose.y - still.y);
        }),
      );
    expect(swing(0)).toBeLessThan(0.01);
    expect(swing(0.5)).toBeGreaterThan(0.1);
    expect(swing(1)).toBeGreaterThan(swing(0.5));
    expect(swing(1)).toBeLessThanOrEqual(CHARGE_SHAKE_PX * still.scale * Math.SQRT2 + 1e-9);
  });

  for (const side of [-1, 1]) {
    it(`despega en J: sube casi recto y se va girando hacia su lado, sin pasarse (side ${side})`, () => {
      const steps = Array.from({ length: 21 }, (_, i) => carPose({ ...aloft, side, lift: i / 20 }));
      const start = steps[0]!;
      const end = steps.at(-1)!;
      // Al principio sube mucho más de lo que se desplaza a un lado.
      const first = steps[2]!;
      expect(start.y - first.y).toBeGreaterThan(3 * Math.abs(first.x - start.x));
      // Siempre hacia arriba y hacia su lado: nunca vuelve atrás ni se pasa.
      for (let i = 1; i < steps.length; i++) {
        const [a, b] = [steps[i - 1]!, steps[i]!];
        expect(b.y).toBeLessThanOrEqual(a.y + 1e-9);
        expect(side * (b.x - a.x)).toBeGreaterThanOrEqual(-1e-9);
        expect(side * (b.x - end.x)).toBeLessThanOrEqual(1e-9);
      }
      // Se ladea hacia su lado en la curva y llega inclinado hacia el centro.
      expect(Math.sign(steps[10]!.tilt)).toBe(side);
      expect(Math.sign(end.tilt)).toBe(-side);
    });
  }

  it('al empezar el despegue se aleja un poco y desde ahí solo se acerca', () => {
    const scales = Array.from({ length: 41 }, (_, i) => carPose({ ...aloft, lift: i / 40 }).scale);
    const low = scales.indexOf(Math.min(...scales));
    expect(low).toBeGreaterThan(0);
    expect(low / 40).toBeLessThan(0.5);
    expect(scales[low]).toBeGreaterThan(0.75);
    expect(scales[low]).toBeLessThan(0.95);
    for (let i = 1; i <= low; i++) expect(scales[i]).toBeLessThanOrEqual(scales[i - 1]!);
    for (let i = low + 1; i < scales.length; i++) expect(scales[i]).toBeGreaterThan(scales[i - 1]!);
  });

  it('en el punto lejano se mece: eslalon ladeándose hacia donde va y acelerones', () => {
    const far = { ...aloft, warp: 1, charge: 1, shot: SHOT_HOLD };
    const still = carPose(far);
    const poses = Array.from({ length: 100 }, (_, i) => carPose({ ...far, sway: 1, time: i * 50 }));
    const xs = poses.map((pose) => pose.x - still.x);
    expect(Math.max(...xs)).toBeGreaterThan(0.8 * still.width);
    expect(Math.min(...xs)).toBeLessThan(-0.8 * still.width);
    expect(Math.max(...xs.map(Math.abs))).toBeLessThan(1.2 * still.width);
    for (let i = 1; i < poses.length; i++) {
      const dx = xs[i]! - xs[i - 1]!;
      if (Math.abs(dx) > 1) expect(Math.sign(poses[i]!.tilt - still.tilt)).toBe(Math.sign(dx));
    }
    const scales = poses.map((pose) => pose.scale / still.scale);
    expect(Math.max(...scales)).toBeGreaterThan(1.05);
    expect(Math.min(...scales)).toBeLessThan(0.95);
    expect(Math.max(...scales.map((k) => Math.abs(k - 1)))).toBeLessThanOrEqual(0.08 + 1e-9);
    // Sin sway, quieto.
    expect(carPose({ ...far, time: 1234 }).x).toBeCloseTo(still.x, 6);
    expect(carPose({ ...far, time: 1234 }).y).toBeCloseTo(still.y, 6);
  });

  it('en el punto lejano flota: sube y baja en un ocho, sin irse lejos', () => {
    const far = { ...aloft, warp: 1, charge: 1, shot: SHOT_HOLD };
    const still = carPose(far);
    const ys = Array.from(
      { length: 400 },
      (_, i) => carPose({ ...far, sway: 1, time: i * 25 }).y - still.y,
    );
    expect(Math.max(...ys)).toBeGreaterThan(0.3 * still.width);
    expect(Math.min(...ys)).toBeLessThan(-0.3 * still.width);
    expect(Math.max(...ys.map(Math.abs))).toBeLessThanOrEqual(0.48 * still.width + 1e-9);
  });

  it('en el viaje está en su punto lejano: más pequeño y hacia el punto de fuga, pero visible', () => {
    const charging = carPose({ ...aloft, warp: 1, charge: 1 });
    const far = carPose({ ...aloft, warp: 1, charge: 1, shot: SHOT_HOLD });
    expect(far.scale).toBeLessThan(charging.scale * 0.6);
    expect(Math.abs(far.x - W / 2)).toBeLessThan(Math.abs(charging.x - W / 2));
    expect(Math.abs(far.y - H * HORIZON)).toBeLessThan(Math.abs(charging.y - H * HORIZON));
    expect(far.visible).toBe(true);
    expect(far.width).toBeGreaterThanOrEqual(20);
  });

  it('cargado y a toda velocidad se queda quieto en su sitio', () => {
    // Quieto ya antes de que salgan las estelas de luz (STILL_WARP).
    const at = (time: number) => carPose({ ...aloft, warp: STILL_WARP, charge: 1, time });
    for (const time of [0, 7, 19, 33, 101]) {
      expect(at(time).x).toBeCloseTo(at(0).x, 6);
      expect(at(time).y).toBeCloseTo(at(0).y, 6);
    }
    expect(at(0).scale).toBeCloseTo(carPose(aloft).scale);
  });

  it('al dispararse se va al punto de fuga, cada vez más pequeño', () => {
    const shot = (value: number) => carPose({ ...aloft, warp: 1, charge: 1, shot: value });
    const steps = [0, 0.1, 0.2, 0.3, 0.4].map(shot);
    for (let i = 1; i < steps.length; i++) {
      const [a, b] = [steps[i - 1]!, steps[i]!];
      expect(b.scale).toBeLessThan(a.scale);
      expect(Math.abs(b.x - W / 2)).toBeLessThan(Math.abs(a.x - W / 2));
      expect(Math.abs(b.y - H * HORIZON)).toBeLessThan(Math.abs(a.y - H * HORIZON));
      if (i > 1) {
        const before = steps[i - 2]!;
        expect(a.scale - b.scale).toBeLessThan(before.scale - a.scale);
      }
    }
    // Casi un punto al llegar el destello, pero sin desaparecer antes.
    expect(shot(1).visible).toBe(true);
    expect(shot(1).scale).toBeLessThan(0.06);
  });

  it('fuera de su sitio queda entero por debajo del borde inferior', () => {
    const pose = carPose({ ...cruise, entry: 0 });
    const height = pose.width * (CAR_BOX.h / CAR_BOX.w);
    expect(pose.y - height / 2).toBeGreaterThanOrEqual(H);
    expect(pose.visible).toBe(false);
  });

  it('cargando brilla más que en crucero', () => {
    expect(carPose({ ...aloft, charge: 1 }).glow).toBeGreaterThan(carPose(cruise).glow);
  });
});

describe('cruiseBox', () => {
  it('rodea el 80,2 % del alto con el alto del coche', () => {
    const box = cruiseBox(390, 844);
    const middle = 844 * (HORIZON + (1 - HORIZON) * 0.45);
    expect((box.top + box.bottom) / 2).toBeCloseTo(middle);
    expect(box.bottom - box.top).toBeCloseTo(carWidth(390) * (CAR_BOX.h / CAR_BOX.w));
  });

  it('su centro es la y del coche en crucero sin traqueteo', () => {
    const box = cruiseBox(W, H);
    expect((box.top + box.bottom) / 2).toBeCloseTo(carPose(cruise).y);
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
    for (const lift of [0.25, 0.5, 0.9, 1]) expect(streaks(1, lift)).toEqual([]);
    expect(streaks(1, 0, 0.5)).toEqual([]);
  });

  it('con una rueda por encima del horizonte, la línea no tiene largo', () => {
    const pose = { ...carPose(cruise), y: H * HORIZON - 40 };
    for (const line of wheelStreaks(pose, W, H, 1, 0, 1)) {
      expect(line.y2).toBe(line.y1);
      expect(line.x2).toBe(line.x1);
    }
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

  it('la estela de luz sale del escape, se aleja del punto de fuga como las estrellas y se apaga en RIBBON_MS', () => {
    const fade = { x: 640, y: 512 };
    const points: RibbonPoint[] = [];
    stepRibbon(points, 16, { x: 820, y: 400 }, fade);
    stepRibbon(points, 16, { x: 820, y: 400 }, fade);
    const [old, fresh] = points;
    expect(fresh).toMatchObject({ x: 820, y: 400 });
    // Más lejos del punto de fuga, en la misma recta: hacia arriba a la
    // derecha, sin caer.
    expect(old!.x).toBeGreaterThan(820);
    expect(old!.y).toBeLessThan(400);
    expect((old!.y - fade.y) / (old!.x - fade.x)).toBeCloseTo((400 - fade.y) / (820 - fade.x));
    for (let t = 0; t < RIBBON_MS; t += 16) stepRibbon(points, 16, null, fade);
    expect(points).toEqual([]);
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

  it('las partículas caen a la velocidad del suelo', () => {
    const fall = (warp: number) => stepTrail([], 100, warp, emitters, () => 0.5)[0]?.vy ?? 0;
    expect(fall(1)).toBeCloseTo(PARTICLE_VY * groundSpeed(1));
    expect(fall(1) / fall(0.2)).toBeCloseTo(groundSpeed(1) / groundSpeed(0.2));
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

describe('vuelo al pulsar el coche', () => {
  /** Un instante sin traqueteo de crucero. */
  const calm = Array.from({ length: 1000 }, (_, i) => i * 10).find((t) => cruiseJolt(t) === 0) ?? 0;
  const still: PoseInput = { ...cruise, time: calm };
  /** Punto de frenada de prueba, en carHop. */
  const BRAKE = 0.25;

  it('sube en vertical HOP_HEIGHT del alto de la ventana, sin moverse de lado ni cambiar de tamaño', () => {
    const ground = carPose({ ...still, h: 900 });
    const up = carPose({ ...still, h: 900, hop: 1 });
    expect(up.y).toBeCloseTo(ground.y - 153);
    expect(carPose({ ...still, hop: 1 }).y).toBeCloseTo(carPose(still).y - HOP_HEIGHT * H);
    expect(up.x).toBe(ground.x);
    expect(up.width).toBe(ground.width);
    expect(up.scale).toBe(ground.scale);
  });

  it('el giro se suma a la inclinación', () => {
    expect(carPose({ ...still, roll: Math.PI }).tilt).toBeCloseTo(carPose(still).tilt + Math.PI);
  });

  it('en el aire no traquetea', () => {
    const t = Array.from({ length: 1000 }, (_, i) => i * 10).find((x) => cruiseJolt(x) !== 0) ?? 0;
    const air = (hop: number) => carPose({ ...cruise, time: t, hop }).y + hop * HOP_HEIGHT * H;
    expect(air(0.5)).toBeCloseTo(carPose(still).y);
  });

  it('al aterrizar traquetea como mucho JOLT_PX y con land 0 nada', () => {
    const base = carPose(still).y;
    for (let t = calm; t < calm + 50; t += 3) {
      if (cruiseJolt(t) !== 0) continue;
      expect(Math.abs(carPose({ ...cruise, time: t, land: 1 }).y - base)).toBeLessThanOrEqual(
        JOLT_PX + 1e-9,
      );
      expect(carPose({ ...cruise, time: t, land: 0 }).y).toBeCloseTo(base);
    }
    const shaking = [1, 4, 7, 10].map((dt) => carPose({ ...cruise, time: calm + dt, land: 1 }).y);
    expect(shaking.some((y) => Math.abs(y - base) > 0.1)).toBe(true);
  });

  it('se le acierta en su caja y un poco alrededor, no más lejos', () => {
    const pose = carPose(still);
    const halfH = (pose.width * CAR_BOX.h) / CAR_BOX.w / 2;
    expect(hitsCar(pose, pose.x, pose.y)).toBe(true);
    expect(hitsCar(pose, pose.x + pose.width / 2 + 5, pose.y)).toBe(true);
    expect(hitsCar(pose, pose.x, pose.y - halfH - 5)).toBe(true);
    expect(hitsCar(pose, pose.x + pose.width / 2 + 20, pose.y)).toBe(false);
    expect(hitsCar(pose, pose.x, pose.y + halfH + HIT_MARGIN + 12)).toBe(false);
  });

  it('chorros: apagados en el suelo; subiendo, solo al principio', () => {
    expect(hopJets(0, 0, 0, BRAKE)).toEqual({ down: 0, spin: 0 });
    expect(hopJets(0.01, 1, 0, BRAKE).down).toBeGreaterThan(0.99);
    expect(hopJets(0.2, 1, 0, BRAKE).down).toBeLessThan(hopJets(0.1, 1, 0, BRAKE).down);
    expect(hopJets(0.4, 1, 0, BRAKE).down).toBe(0);
    expect(hopJets(1, 1, 0, BRAKE).down).toBe(0);
  });

  it('mientras gira, solo los del giro, a tope al empezar, con su sentido, y apagados desde ROLL_PUSH', () => {
    expect(hopJets(0.6, 1, 0.01, BRAKE).down).toBe(0);
    expect(hopJets(0.6, 1, 0.01, BRAKE).spin).toBeGreaterThan(0.99);
    expect(hopJets(0.6, 1, -0.01, BRAKE).spin).toBeLessThan(-0.99);
    expect(hopJets(0.6, 1, 1, BRAKE).spin).toBeLessThan(hopJets(0.6, 1, 0.5, BRAKE).spin);
    expect(Math.abs(hopJets(0.6, 1, ROLL_PUSH, BRAKE).spin)).toBe(0);
    expect(Math.abs(hopJets(0.6, 1, -Math.PI, BRAKE).spin)).toBe(0);
    expect(Math.abs(hopJets(0.6, 1, 2 * Math.PI - ROLL_PUSH, BRAKE).spin)).toBe(0);
  });

  it('al final del giro, los contrarios, cada vez más fuertes, para frenarlo', () => {
    const end = 2 * Math.PI;
    expect(hopJets(0.6, 1, end - 0.01, BRAKE).spin).toBeLessThan(-0.99);
    expect(hopJets(0.6, 1, -(end - 0.01), BRAKE).spin).toBeGreaterThan(0.99);
    expect(hopJets(0.6, 1, end - 0.5, BRAKE).spin).toBeGreaterThan(
      hopJets(0.6, 1, end - 0.2, BRAKE).spin,
    );
    expect(hopJets(0.6, 1, end - 0.01, BRAKE).down).toBe(0);
    // Girando a la derecha, frenan la rueda derecha (abajo) y el escape izquierdo (arriba).
    const pose = carPose({ ...still, hop: 1 });
    const { down, spin } = hopJets(1, 1, end - 0.01, BRAKE);
    const where = (jets: { x: number; y: number; dy: number }[]) =>
      jets.map(({ x, y, dy }) => [x, y, dy]);
    expect(where(hopJetList(pose, down, spin))).toEqual(where(hopJetList(pose, 0, -1)));
  });

  it('cayendo, sin chorros hasta el punto de frenada y a tope por debajo', () => {
    for (const brakeAt of [0.1, 0.3]) {
      expect(hopJets(0.9, -1, 0, brakeAt).down).toBe(0);
      expect(hopJets(brakeAt + 0.01, -1, 0, brakeAt).down).toBe(0);
      expect(hopJets(0.75 * brakeAt, -1, 0, brakeAt).down).toBe(1);
      expect(hopJets(0.01, -1, 0, brakeAt).down).toBe(1);
    }
  });

  it('la frenada empieza a HOP_BRAKE_CARS anchos del suelo, como mucho a media altura', () => {
    expect(hopBrakeAt(1440, 900)).toBeCloseTo((0.8 * carWidth(1440)) / 153);
    expect(hopBrakeAt(390, 844)).toBeLessThan(hopBrakeAt(1440, 900));
    expect(hopBrakeAt(1440, 100)).toBe(0.5);
  });

  it('girando hay exactamente dos chorros', () => {
    const pose = carPose({ ...still, hop: 0.8, roll: 1 });
    const { down, spin } = hopJets(0.8, 1, 1, BRAKE);
    expect(hopJetList(pose, down, spin)).toHaveLength(2);
  });

  it('el vapor sale en la dirección de su chorro, tiene tope y se acaba', () => {
    const random = seeded(3);
    const vapor: Particle[] = [];
    const jet = { x: 100, y: 100, dx: 0, dy: 1, strength: 1 };
    const far = 10_000;
    stepVapor(vapor, 16, [jet], far, random);
    expect(vapor.length).toBeGreaterThan(0);
    stepVapor(vapor, 16, [], far, random);
    for (const p of vapor) expect(p.y).toBeGreaterThan(100);
    for (let i = 0; i < 200; i++) stepVapor(vapor, 16, [jet, jet, jet], far, random);
    expect(vapor.length).toBeLessThanOrEqual(MAX_VAPOR);
    for (let i = 0; i < 50; i++) stepVapor(vapor, 16, [], far, random);
    expect(vapor).toHaveLength(0);
  });

  it('el vapor que llega al suelo no lo pasa y se abre a los dos lados', () => {
    const random = seeded(5);
    const vapor: Particle[] = [];
    const ground = 100;
    const jet = { x: 50, y: ground, dx: 0, dy: 1, strength: 1 };
    stepVapor(vapor, 16, [jet], ground, random);
    const before = new Map(vapor.map((p) => [p, Math.abs(p.vx)]));
    stepVapor(vapor, 16, [], ground, random);
    for (const [p, vx] of before) {
      expect(p.y).toBe(ground);
      expect(p.vy).toBe(0);
      expect(Math.abs(p.vx)).toBeGreaterThan(vx);
    }
    for (let i = 0; i < 30; i++) {
      stepVapor(vapor, 16, [jet], ground, random);
      for (const p of vapor) expect(p.y).toBeLessThanOrEqual(ground);
    }
    expect(vapor.some((p) => p.x < 45)).toBe(true);
    expect(vapor.some((p) => p.x > 55)).toBe(true);
  });

  it('el vapor hacia arriba no nota el suelo', () => {
    const random = seeded(7);
    const vapor: Particle[] = [];
    stepVapor(vapor, 16, [{ x: 50, y: 90, dx: 0, dy: -1, strength: 1 }], 100, random);
    const vy = vapor.map((p) => p.vy);
    stepVapor(vapor, 16, [], 100, random);
    vapor.forEach((p, i) => {
      expect(p.vy).toBeLessThan(0);
      expect(p.vy).toBeCloseTo((vy[i] ?? 0) * Math.exp(-16 / 200));
    });
  });

  describe('chorros del giro', () => {
    const pose = carPose({ ...still, hop: 0.5 });
    const at = (j: { x: number; y: number }, p: { x: number; y: number }) => {
      expect(j.x).toBeCloseTo(p.x);
      expect(j.y).toBeCloseTo(p.y);
    };
    const ventTop = (i: 0 | 1) => carPoint(pose, VENTS[i].x + VENTS[i].w / 2, VENTS[i].y);

    it('girando a la derecha, abajo la rueda izquierda y arriba el escape derecho', () => {
      const jets = hopJetList(pose, 0, 1);
      expect(jets).toHaveLength(2);
      at(jets[0]!, carPoint(pose, ...WHEELS[0]));
      expect(jets[0]!.dy).toBeCloseTo(1);
      at(jets[1]!, ventTop(1));
      expect(jets[1]!.dy).toBeCloseTo(-1);
    });

    it('girando a la izquierda, al revés', () => {
      const jets = hopJetList(pose, 0, -1);
      expect(jets).toHaveLength(2);
      at(jets[0]!, carPoint(pose, ...WHEELS[1]));
      expect(jets[0]!.dy).toBeCloseTo(1);
      at(jets[1]!, ventTop(0));
      expect(jets[1]!.dy).toBeCloseTo(-1);
    });

    it('sin giro, en el aire, solo las dos ruedas hacia abajo; en el suelo, nada', () => {
      const jets = hopJetList(pose, 0.8, 0);
      expect(jets).toHaveLength(2);
      for (const j of jets) expect(j.dy).toBeCloseTo(1);
      expect(hopJetList(carPose(still), 0, 0)).toHaveLength(0);
    });

    it('giran con el coche', () => {
      const turned = carPose({ ...still, hop: 0.5, roll: Math.PI / 2 });
      const [wheel, vent] = hopJetList(turned, 0, 1);
      // Recto, la rueda sopla hacia abajo; girado 90° a la derecha, hacia la izquierda.
      expect(wheel!.dx).toBeCloseTo(-1);
      expect(vent!.dx).toBeCloseTo(1);
    });
  });
});
