import { afterEach, describe, expect, it, vi } from 'vitest';
import { advance, project } from './sky';
import {
  ACCEL_MS,
  BRAKE_MS,
  carCharge,
  carEntry,
  carLift,
  carShot,
  carSide,
  CHARGE_MS,
  CHARGE_WARP,
  DASH_MS,
  FLASH_IN_MS,
  flash,
  groundSpeed,
  PERIOD_MS,
  ROAD_ROW,
  LIFT_MS,
  sceneX,
  carSway,
  LIFT_START_MS,
  SHOT_HOLD,
  sceneY,
  shake,
  shakeOffset,
  shakeScene,
  roadOpacity,
  roadPhase,
  runWarp,
  warp,
  warpDuration,
  warpTotal,
} from './scene';

describe('roadPhase', () => {
  it('en pleno salto avanza más que en crucero', () => {
    const cruise = roadPhase(0, 16, 0);
    const jump = roadPhase(0, 16, 1);
    expect(cruise).toBeGreaterThan(0);
    expect(jump).toBeGreaterThan(cruise * 10);
  });

  it('se queda entre 0 y 1', () => {
    expect(roadPhase(0.99, 2400, 0)).toBeCloseTo(0.99);
    expect(roadPhase(0.5, 1200, 0)).toBeCloseTo(0);
  });
});

describe('salto', () => {
  it('dura en proporción a los años, entre 3,4 y 6,7 s hasta el destello', () => {
    expect(warpDuration(1)).toBeGreaterThan(3400);
    expect(warpDuration(14)).toBe(4450);
    expect(warpDuration(10)).toBeLessThan(warpDuration(20));
    expect(warpDuration(60)).toBeLessThanOrEqual(6700);
    expect(warpDuration(500)).toBe(6700);
  });

  it('la autopista se retira con la velocidad, sin saltos', () => {
    expect(roadOpacity(0)).toBe(1);
    expect(roadOpacity(0.75)).toBeGreaterThan(0);
    expect(roadOpacity(0.75)).toBeLessThan(1);
    expect(roadOpacity(1)).toBe(0);
  });

  it('mientras el coche carga se sigue viendo la autopista', () => {
    expect(roadOpacity(CHARGE_WARP)).toBe(1);
  });

  it('siempre destella y frena', () => {
    expect(warpTotal(5)).toBe(warpDuration(5) + FLASH_IN_MS + BRAKE_MS);
  });

  it('la velocidad del suelo crece con warp', () => {
    expect(groundSpeed(0)).toBe(1);
    expect(groundSpeed(1)).toBeGreaterThan(groundSpeed(0.5));
  });

  it('a la velocidad del arranque, el borde de la autopista corre como las estrellas que pasan a su altura', () => {
    // Escritorio, 1280×800: la autopista ocupa el 36 % inferior (288 px).
    const scale = 1280;
    const below = 288;
    // Borde inferior: avanza una fila (ROAD_ROW px) cada PERIOD_MS / groundSpeed.
    const road = (ROAD_ROW * groundSpeed(CHARGE_WARP) * 1000) / PERIOD_MS;
    // Una estrella de velocidad media que pasa a esa distancia del horizonte.
    const star = { x: 0, y: 0.9 };
    const z = (star.y * scale * 0.25) / below;
    const dt = 10;
    const next = advance(z, dt, CHARGE_WARP, 1.175);
    const sky =
      ((project(star, next, 0, 0, scale).y - project(star, z, 0, 0, scale).y) * 1000) / dt;
    expect(road / sky).toBeGreaterThan(0.8);
    expect(road / sky).toBeLessThan(1.25);
  });
});

describe('runWarp', () => {
  afterEach(async () => {
    // Que acabe el salto: un fotograma pendiente bajo el reloj falso dejaría
    // parado a motion en el test siguiente.
    if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(10_000);
    vi.useRealTimers();
  });

  it('avisa una vez al empezar la frenada', async () => {
    vi.useFakeTimers();
    const onBrake = vi.fn();
    let done = false;
    void runWarp(25, { onBrake }).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(warpDuration(25) + FLASH_IN_MS - 1);
    expect(onBrake).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onBrake).toHaveBeenCalledOnce();
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(BRAKE_MS);
    expect(onBrake).toHaveBeenCalledOnce();
    expect(done).toBe(true);
  });
});

describe('coche en el salto', () => {
  afterEach(async () => {
    // Que acabe el salto: un fotograma pendiente bajo el reloj falso dejaría
    // parado a motion en el test siguiente.
    if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(10_000);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** ¿Cambia el valor en el siguiente paso del reloj? */
  async function moving(value: { get(): number }) {
    const before = value.get();
    await vi.advanceTimersByTimeAsync(50);
    return value.get() !== before;
  }

  it('arranca, despega durante el arranque, carga y viaja a toda velocidad, en ese orden', async () => {
    vi.useFakeTimers();
    void runWarp(5, {}, () => 0.9);
    expect(carSide.get()).toBe(1);
    await vi.advanceTimersByTimeAsync(LIFT_START_MS - 60);
    expect(warp.get()).toBeGreaterThan(0);
    expect(await moving(carLift)).toBe(false);
    await vi.advanceTimersByTimeAsync(10);
    expect(await moving(carLift)).toBe(true);
    // Despega con el coche ya lanzado, antes de acabar el arranque.
    expect(LIFT_START_MS).toBeLessThan(ACCEL_MS);
    expect(LIFT_START_MS).toBeGreaterThanOrEqual(1200);
    expect(warp.get()).toBeGreaterThan(0.7 * CHARGE_WARP);
    expect(warp.get()).toBeLessThan(CHARGE_WARP);
    await vi.advanceTimersByTimeAsync(LIFT_MS - 110);
    expect(await moving(carCharge)).toBe(false);
    expect(warp.get()).toBeCloseTo(CHARGE_WARP);
    await vi.advanceTimersByTimeAsync(10);
    expect(await moving(carCharge)).toBe(true);
    await vi.advanceTimersByTimeAsync(CHARGE_MS - 110);
    expect(warp.get()).toBeCloseTo(CHARGE_WARP);
    await vi.advanceTimersByTimeAsync(360);
    expect(warp.get()).toBeCloseTo(1);
  });

  it('al despegar llega a su sitio sin pasarse', async () => {
    vi.useFakeTimers();
    void runWarp(5);
    await vi.advanceTimersByTimeAsync(LIFT_START_MS);
    let top = 0;
    for (let t = 0; t < LIFT_MS; t += 20) {
      await vi.advanceTimersByTimeAsync(20);
      top = Math.max(top, carLift.get());
    }
    expect(top).toBeLessThanOrEqual(1);
    await vi.advanceTimersByTimeAsync(20);
    expect(carLift.get()).toBe(1);
  });

  it('en el viaje se aleja a su punto lejano y se queda ahí', async () => {
    vi.useFakeTimers();
    void runWarp(60);
    await vi.advanceTimersByTimeAsync(LIFT_START_MS + LIFT_MS + CHARGE_MS - 20);
    expect(carShot.get()).toBe(0);
    await vi.advanceTimersByTimeAsync(1000);
    expect(carShot.get()).toBeCloseTo(SHOT_HOLD, 5);
    await vi.advanceTimersByTimeAsync(1500);
    expect(carShot.get()).toBeCloseTo(SHOT_HOLD, 5);
  });

  for (const years of [5, 60]) {
    it(`con ${years} años se mece en el punto lejano y se para antes del disparo`, async () => {
      vi.useFakeTimers();
      void runWarp(years);
      const travel = LIFT_START_MS + LIFT_MS + CHARGE_MS;
      await vi.advanceTimersByTimeAsync(travel - 20);
      expect(carSway.get()).toBe(0);
      let top = 0;
      for (let t = travel - 20; t < warpDuration(years) - DASH_MS; t += 20) {
        await vi.advanceTimersByTimeAsync(20);
        top = Math.max(top, carSway.get());
      }
      // En un salto corto el viaje es breve y apenas llega a mecerse.
      expect(top).toBeGreaterThan(years === 60 ? 0.99 : 0.1);
      // Al empezar el disparo ya no se mece (un fotograma de margen).
      expect(carSway.get()).toBeLessThan(0.01);
    });
  }

  it('se dispara desde su punto lejano justo antes del destello', async () => {
    vi.useFakeTimers();
    void runWarp(60);
    await vi.advanceTimersByTimeAsync(warpDuration(60) - DASH_MS - 20);
    expect(carShot.get()).toBeCloseTo(SHOT_HOLD, 5);
    expect(carLift.get()).toBe(1);
    await vi.advanceTimersByTimeAsync(20 + DASH_MS / 2);
    expect(carShot.get()).toBeGreaterThan(SHOT_HOLD);
    expect(carShot.get()).toBeLessThan(0.5);
    await vi.advanceTimersByTimeAsync(DASH_MS / 2 + FLASH_IN_MS - 1);
    expect(carShot.get()).toBeGreaterThan(0.95);
  });

  it('elige el lado de la carga al azar', () => {
    vi.useFakeTimers();
    void runWarp(5, {}, () => 0.1);
    expect(carSide.get()).toBe(-1);
  });

  for (const years of [5, 25]) {
    it(`con ${years} años desaparece en el destello y vuelve a su sitio al frenar`, async () => {
      vi.useFakeTimers();
      const onImpact = vi.fn();
      let done = false;
      void runWarp(years, { onImpact }).then(() => {
        done = true;
      });
      await vi.advanceTimersByTimeAsync(warpDuration(years) + FLASH_IN_MS - 1);
      expect(onImpact).not.toHaveBeenCalled();
      expect(flash.get()).toBeGreaterThan(0.5);
      await vi.advanceTimersByTimeAsync(1);
      for (const value of [carLift, carCharge, carShot, carEntry]) expect(value.get()).toBe(0);
      expect(onImpact).toHaveBeenCalledOnce();
      await vi.advanceTimersByTimeAsync(BRAKE_MS);
      expect(done).toBe(true);
      expect(carEntry.get()).toBe(1);
      for (const value of [carLift, carCharge, carShot]) expect(value.get()).toBe(0);
      expect(onImpact).toHaveBeenCalledOnce();
    });
  }

  it('al frenar, el coche entra con la misma curva que el escenario', async () => {
    vi.useFakeTimers();
    void runWarp(5);
    await vi.advanceTimersByTimeAsync(warpDuration(5) + FLASH_IN_MS);
    for (const t of [100, 250, 250, 250]) {
      await vi.advanceTimersByTimeAsync(t);
      expect(carEntry.get()).toBeCloseTo(1 - warp.get(), 1);
    }
  });

  it('con movimiento reducido no se mueve nada', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
    }));
    const onImpact = vi.fn();
    await runWarp(25, { onImpact });
    expect(onImpact).not.toHaveBeenCalled();
    expect(carEntry.get()).toBe(1);
    expect(carLift.get()).toBe(0);
    expect(warp.get()).toBe(0);
  });
});

describe('temblor del fondo', () => {
  afterEach(async () => {
    // Que acabe el salto: un fotograma pendiente bajo el reloj falso dejaría
    // parado a motion en el test siguiente.
    if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(10_000);
    vi.useRealTimers();
  });

  it('nunca se desplaza más que la fuerza del temblor', () => {
    for (const r of [0, 0.25, 0.5, 0.999]) {
      expect(Math.abs(shakeOffset(6, () => r))).toBeLessThanOrEqual(6);
    }
    expect(shakeOffset(6, () => 0)).toBe(-6);
    expect(shakeOffset(0, () => 0.9)).toBeCloseTo(0);
  });

  it('se apaga del todo al acabar su duración', async () => {
    vi.useFakeTimers();
    shakeScene(6, 800, () => 0.9);
    await vi.advanceTimersByTimeAsync(800);
    expect(shake.get()).toBe(0);
    expect(sceneX.get()).toBeCloseTo(0);
    expect(sceneY.get()).toBeCloseTo(0);
  });
});
