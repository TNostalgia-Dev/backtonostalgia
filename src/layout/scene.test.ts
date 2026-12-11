import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BRAKE_MS,
  carEntry,
  carLift,
  FLASH_IN_MS,
  flashStrength,
  isLongJump,
  sceneX,
  sceneY,
  shake,
  shakeOffset,
  shakeScene,
  roadOpacity,
  roadPhase,
  runWarp,
  warpDuration,
  warpPeak,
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
  it('dura en proporción a los años, entre 2,1 y 5,4 s', () => {
    expect(warpDuration(0)).toBe(2100);
    expect(warpDuration(14)).toBe(3150);
    expect(warpDuration(10)).toBeLessThan(warpDuration(20));
    expect(warpDuration(500)).toBe(5400);
  });

  it('un salto corto no llega al túnel; uno largo, sí', () => {
    expect(roadOpacity(warpPeak(5))).toBe(1);
    expect(roadOpacity(warpPeak(25))).toBe(0);
    expect(warpPeak(40)).toBe(1);
  });

  it('solo destella si la autopista se ha apagado por la velocidad', () => {
    expect(flashStrength(5)).toBe(0);
    expect(flashStrength(10)).toBe(0);
    expect(flashStrength(18)).toBeGreaterThan(0);
    expect(flashStrength(25)).toBe(1);
  });

  it('la autopista se retira con la velocidad, sin saltos', () => {
    expect(roadOpacity(0)).toBe(1);
    expect(roadOpacity(0.75)).toBeGreaterThan(0);
    expect(roadOpacity(0.75)).toBeLessThan(1);
    expect(roadOpacity(1)).toBe(0);
  });

  it('frena poco a poco, con destello solo si hubo túnel', () => {
    expect(warpTotal(5)).toBe(warpDuration(5) + BRAKE_MS);
    expect(warpTotal(25)).toBe(warpDuration(25) + FLASH_IN_MS + BRAKE_MS);
  });
});

describe('runWarp', () => {
  afterEach(() => {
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
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('vuela solo en los saltos que acaban en destello', () => {
    expect(isLongJump(5)).toBe(false);
    expect(isLongJump(11)).toBe(false);
    expect(isLongJump(12)).toBe(true);
    expect(isLongJump(25)).toBe(true);
  });

  it('en un salto largo desaparece en el destello y vuelve a su sitio al frenar', async () => {
    vi.useFakeTimers();
    const onImpact = vi.fn();
    let done = false;
    void runWarp(25, { onImpact }).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(warpDuration(25) + FLASH_IN_MS - 1);
    expect(onImpact).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(carLift.get()).toBe(0);
    expect(carEntry.get()).toBe(0);
    expect(onImpact).toHaveBeenCalledOnce();
    expect(onImpact).toHaveBeenCalledWith('flash');
    await vi.advanceTimersByTimeAsync(BRAKE_MS);
    expect(done).toBe(true);
    expect(carEntry.get()).toBe(1);
    expect(carLift.get()).toBe(0);
    expect(onImpact).toHaveBeenCalledOnce();
  });

  it('en un salto corto se queda en la carretera y tiembla al acabar', async () => {
    vi.useFakeTimers();
    const onImpact = vi.fn();
    void runWarp(5, { onImpact });
    await vi.advanceTimersByTimeAsync(warpTotal(5) - 1);
    expect(onImpact).not.toHaveBeenCalled();
    expect(carLift.get()).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(onImpact).toHaveBeenCalledOnce();
    expect(onImpact).toHaveBeenCalledWith('settle');
    expect(carLift.get()).toBe(0);
    expect(carEntry.get()).toBe(1);
  });

  it('con movimiento reducido no hay impacto', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
    }));
    const onImpact = vi.fn();
    await runWarp(25, { onImpact });
    expect(onImpact).not.toHaveBeenCalled();
    expect(carEntry.get()).toBe(1);
  });
});

describe('temblor del fondo', () => {
  afterEach(() => {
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
