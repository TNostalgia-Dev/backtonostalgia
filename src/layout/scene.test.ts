import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BRAKE_MS,
  FLASH_IN_MS,
  flashStrength,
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
    void runWarp(25, onBrake).then(() => {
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
