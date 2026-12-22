import { describe, expect, it } from 'vitest';
import {
  FLASH_IN_MS,
  HOP_DOWN_MS,
  HOP_UP_MS,
  LAND_MS,
  LIFT_START_MS,
  warpDuration,
  warpTotal,
} from '../layout/scene';
import { hopScore, travelScore, type Layer } from './carSounds';

const EPS = 1e-9;
const starts = (layers: Layer[]) => layers.map((l) => l.at);
const startsNear = (layers: Layer[], t: number, tolerance = EPS) =>
  layers.some((l) => Math.abs(l.at - t) <= tolerance);

function wellFormed(layers: Layer[]) {
  for (const layer of layers) {
    expect(layer.at).toBeLessThan(layer.until);
    const curves = [layer.gain, layer.freq, layer.filter?.freq].filter((c) => c !== undefined);
    for (const curve of curves) {
      const times = curve.map(([t]) => t);
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(times[0]).toBeGreaterThanOrEqual(layer.at - EPS);
      expect(times.at(-1)).toBeLessThanOrEqual(layer.until + EPS);
    }
    expect(layer.gain[0]).toEqual([layer.at, 0]);
    expect(layer.gain.at(-1)).toEqual([layer.until, 0]);
    if (layer.source === 'noise') expect(layer.freq).toBeUndefined();
    if (layer.tremolo) expect(layer.tremolo.depth).toBeLessThanOrEqual(0.5);
  }
}

describe('travelScore', () => {
  it('el estallido suena con el destello', () => {
    for (const years of [0, 5, 40]) {
      const flash = warpDuration(years) / 1000;
      // Entre el principio del destello y su pico, cuando tiembla el fondo.
      const half = FLASH_IN_MS / 2000;
      expect(startsNear(travelScore(years, false), flash + half, half + EPS)).toBe(true);
    }
  });

  it('todo se apaga al acabar la frenada', () => {
    for (const years of [0, 5, 40]) {
      const until = Math.max(...travelScore(years, false).map((l) => l.until));
      expect(until).toBeCloseTo(warpTotal(years) / 1000);
    }
  });

  it('empieza con el arranque y los propulsores entran con el despegue', () => {
    const layers = travelScore(10, false);
    expect(Math.min(...starts(layers))).toBe(0);
    expect(startsNear(layers, LIFT_START_MS / 1000)).toBe(true);
  });

  it('el túnel suena más cuantos más años', () => {
    const tunnel = (years: number) => {
      const layer = travelScore(years, false).find(
        (l) => l.filter?.type === 'bandpass' && l.filter.q === 1.2,
      );
      return layer ? layer.until - layer.at : 0;
    };
    expect(tunnel(40)).toBeGreaterThan(tunnel(5));
  });

  it('con movimiento reducido solo suena el estallido', () => {
    const layers = travelScore(10, true);
    expect(layers.length).toBeGreaterThan(0);
    expect(starts(layers).every((t) => t === 0)).toBe(true);
    expect(Math.max(...layers.map((l) => l.until))).toBeLessThanOrEqual(2);
  });

  it('todas las capas están bien formadas', () => {
    for (const years of [0, 5, 40]) wellFormed(travelScore(years, false));
    wellFormed(travelScore(10, true));
  });
});

describe('hopScore', () => {
  const ground = (HOP_UP_MS + HOP_DOWN_MS) / 1000;

  it('acaba con el vuelo', () => {
    const until = Math.max(...hopScore(0.5).map((l) => l.until));
    expect(until).toBeLessThanOrEqual((HOP_UP_MS + HOP_DOWN_MS + LAND_MS) / 1000 + EPS);
  });

  it('golpea al tocar el suelo y los chorros frenan desde brakeAt', () => {
    for (const brakeAt of [0.2, 0.5]) {
      const layers = hopScore(brakeAt);
      expect(startsNear(layers, ground)).toBe(true);
      expect(startsNear(layers, (HOP_UP_MS + HOP_DOWN_MS * (1 - brakeAt)) / 1000)).toBe(true);
    }
  });

  it('todas las capas están bien formadas', () => {
    wellFormed(hopScore(0.2));
    wellFormed(hopScore(0.5));
  });
});
