import { describe, expect, it, vi } from 'vitest';
import { fakeAudioContext } from '../test/fakeAudioContext';
import { CAR_CUT_S, type Layer } from './carSounds';
import { EFFECTS, revealEffect } from './effects';
import { createAudioEngine } from './engine';

function setup(settings = { effects: true }) {
  const fake = fakeAudioContext();
  const createContext = vi.fn(() => fake.context);
  const engine = createAudioEngine(createContext, settings);
  return { fake, createContext, engine };
}

/** Desbloqueado en t = 10, con lo creado al desbloquear (bus y eco) ya contado. */
function unlocked(settings = { effects: true }) {
  const ctx = setup(settings);
  ctx.engine.unlock();
  ctx.fake.raw.currentTime = 10;
  const bus = ctx.fake.gains[0];
  const base = { gains: ctx.fake.gains.length, filters: ctx.fake.filters.length };
  return {
    ...ctx,
    bus,
    newGains: () => ctx.fake.gains.slice(base.gains),
    newFilters: () => ctx.fake.filters.slice(base.filters),
  };
}

describe('createAudioEngine', () => {
  it('no crea el AudioContext hasta la primera interacción', () => {
    const { createContext, engine } = setup();
    engine.playEffect('accepted');
    expect(createContext).not.toHaveBeenCalled();
  });

  it('al desbloquear crea un único contexto y lo reanuda', () => {
    const { fake, createContext, engine } = setup();
    engine.unlock();
    engine.unlock();
    expect(createContext).toHaveBeenCalledOnce();
    expect(fake.raw.resume).toHaveBeenCalledOnce();
  });

  it('el bus de efectos va a la salida y el eco, al bus', () => {
    const { fake, engine } = setup();
    engine.unlock();
    const [bus] = fake.gains;
    expect(bus?.connect).toHaveBeenCalledWith(fake.destination);
    expect(bus?.gain.value).toBeGreaterThan(0);
    // El eco se repite: retardo → filtro → realimentación → retardo, y el filtro sale al bus.
    expect(fake.delays).toHaveLength(1);
    const [echoFilter] = fake.filters;
    expect(echoFilter?.connect).toHaveBeenCalledWith(bus);
  });

  it('silenciar el sonido corta la ganancia del bus y volver a activarlo la recupera', () => {
    const { fake, engine } = setup();
    engine.unlock();
    engine.setSettings({ effects: false });
    expect(fake.gains[0]?.gain.value).toBe(0);
    engine.setSettings({ effects: true });
    expect(fake.gains[0]?.gain.value).toBeGreaterThan(0);
  });
});

describe('playEffect', () => {
  const oscillatorLayers = (name: keyof typeof EFFECTS) =>
    EFFECTS[name].filter((layer) => layer.source !== 'noise');

  it('toca cada capa del efecto, conectada al bus', () => {
    const { fake, engine, bus, newGains } = unlocked();
    engine.playEffect('close');
    expect(fake.oscillators).toHaveLength(oscillatorLayers('close').length);
    expect(fake.oscillators.map((osc) => osc.frequency.value)).toEqual(
      oscillatorLayers('close').map((layer) => layer.freq?.[0]?.[1]),
    );
    expect(fake.oscillators.every((osc) => osc.start.mock.calls[0]?.[0] !== undefined)).toBe(true);
    // Cada capa acaba en su volumen, que va al bus.
    expect(newGains().some((gain) => gain.connect.mock.calls.some(([to]) => to === bus))).toBe(
      true,
    );
  });

  it('cada nota suena doblada por una voz desafinada', () => {
    const { fake, engine } = unlocked();
    engine.playEffect('tick');
    const [a, b] = fake.oscillators.map((osc) => osc.frequency.value);
    expect(fake.oscillators).toHaveLength(2);
    expect(b).toBeGreaterThan(a ?? 0);
    expect(b).toBeLessThan((a ?? 0) * 1.01);
  });

  it('con step 12 sube una octava, también los filtros', () => {
    const plain = unlocked();
    plain.engine.playEffect('accepted');
    const octave = unlocked();
    octave.engine.playEffect('accepted', 12);
    expect(octave.fake.oscillators.map((o) => o.frequency.value)).toEqual(
      plain.fake.oscillators.map((o) => o.frequency.value * 2),
    );
    expect(octave.newFilters().map((f) => f.frequency.value)).toEqual(
      plain.newFilters().map((f) => f.frequency.value * 2),
    );
  });

  it('las capas con eco mandan también al eco', () => {
    const { fake, engine, newGains } = unlocked();
    const echoInput = fake.gains[1];
    engine.playEffect('go');
    expect(
      newGains().some((gain) => gain.connect.mock.calls.some(([to]) => to === echoInput)),
    ).toBe(true);
  });

  it('los deslizamientos de frecuencia van hasta la nota final', () => {
    const { fake, engine } = unlocked();
    engine.playEffect('rejected');
    expect(fake.oscillators[0]?.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(
      110,
      expect.any(Number),
    );
  });

  it('con los efectos desactivados no suena ningún efecto', () => {
    const { fake, engine } = unlocked({ effects: false });
    engine.playEffect('accepted');
    expect(fake.oscillators).toHaveLength(0);
    expect(fake.bufferSources).toHaveLength(0);
    expect(fake.gains[0]?.gain.value).toBe(0);
  });

  it('cada nivel de rareza tiene su sonido de revelado y el de la Reliquia es distinto', () => {
    const sounds = (['siempre', 'ayer', 'retro', 'vintage', 'reliquia'] as const).map((tier) =>
      JSON.stringify(EFFECTS[revealEffect(tier)]),
    );
    expect(new Set(sounds).size).toBe(5);
  });

  it('"¡YA!" es más largo y más agudo que cada número de la cuenta', () => {
    const end = (layers: readonly Layer[]) => Math.max(...layers.map((l) => l.until));
    const top = (layers: readonly Layer[]) =>
      Math.max(...layers.flatMap((l) => (l.freq ?? []).map(([, hz]) => hz)));
    expect(end(EFFECTS.go)).toBeGreaterThan(end(EFFECTS.count));
    expect(top(EFFECTS.go)).toBeGreaterThan(top(EFFECTS.count));
  });
});

describe('playCar', () => {
  const tone: Layer = {
    source: 'sawtooth',
    at: 0.5,
    until: 2,
    freq: [
      [0.5, 50],
      [2, 150],
    ],
    gain: [
      [0.5, 0],
      [1, 0.4],
      [2, 0],
    ],
  };
  const hiss: Layer = {
    source: 'noise',
    at: 0,
    until: 1,
    filter: { type: 'bandpass', q: 2, freq: [[0, 3000]] },
    tremolo: { hz: 30, depth: 0.4 },
    gain: [
      [0, 0],
      [1, 0],
    ],
  };

  it('una capa de oscilador suena con su tipo, su curva de tono y sus tiempos', () => {
    const { fake, engine } = unlocked();
    engine.playCar([tone]);
    const [osc] = fake.oscillators;
    expect(osc?.type).toBe('sawtooth');
    expect(osc?.start).toHaveBeenCalledWith(10.5);
    expect(osc?.stop).toHaveBeenCalledWith(12);
    expect(osc?.frequency.setValueAtTime).toHaveBeenCalledWith(50, 10.5);
    expect(osc?.frequency.linearRampToValueAtTime).toHaveBeenCalledWith(150, 12);
  });

  it('una capa de ruido usa el ruido en bucle, su filtro y su trémolo', () => {
    const { fake, engine, newFilters } = unlocked();
    engine.playCar([hiss]);
    const [source] = fake.bufferSources;
    expect(source?.loop).toBe(true);
    expect(source?.buffer).not.toBeNull();
    expect(source?.start.mock.calls[0]?.[0]).toBe(10);
    const [filter] = newFilters();
    expect(filter?.type).toBe('bandpass');
    expect(filter?.Q.value).toBe(2);
    // El LFO del trémolo, a sus Hz.
    expect(fake.oscillators).toHaveLength(1);
    expect(fake.oscillators[0]?.frequency.value).toBe(30);
  });

  it('el sonido va al bus de efectos', () => {
    const { engine, bus, newGains } = unlocked();
    engine.playCar([tone]);
    const [out] = newGains();
    expect(out?.connect).toHaveBeenCalledWith(bus);
  });

  it('sin desbloquear o sin sonido no suena', () => {
    const locked = setup();
    locked.engine.playCar([tone, hiss]);
    expect(locked.fake.oscillators).toHaveLength(0);

    const { fake, engine } = unlocked({ effects: false });
    engine.playCar([tone, hiss]);
    expect(fake.oscillators).toHaveLength(0);
    expect(fake.bufferSources).toHaveLength(0);
  });

  it('un sonido del coche calla al anterior', () => {
    const { fake, engine, newGains } = unlocked();
    engine.playCar([tone]);
    const [first] = newGains();
    const [osc] = fake.oscillators;
    engine.playCar([hiss]);
    expect(first?.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 10 + CAR_CUT_S);
    expect(osc?.stop).toHaveBeenLastCalledWith(10 + CAR_CUT_S);
  });

  it('apagar el sonido a mitad lo calla', () => {
    const { fake, engine } = unlocked();
    engine.playCar([tone]);
    engine.setSettings({ effects: false });
    expect(fake.gains[0]?.gain.value).toBe(0);
  });
});
