import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeAudioContext } from '../test/fakeAudioContext';
import { EFFECTS, revealEffect } from './effects';
import { createAudioEngine } from './engine';
import { midiToFreq, stepDuration, THEME } from './music';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function setup(settings = { effects: true, music: true }) {
  const fake = fakeAudioContext();
  const createContext = vi.fn(() => fake.context);
  const engine = createAudioEngine(createContext, settings);
  return { fake, createContext, engine };
}

describe('createAudioEngine', () => {
  it('no crea el AudioContext hasta la primera interacción', () => {
    const { createContext, engine } = setup();
    engine.playEffect('accepted');
    engine.startMusic();
    expect(createContext).not.toHaveBeenCalled();
  });

  it('al desbloquear crea un único contexto y lo reanuda', () => {
    const { fake, createContext, engine } = setup();
    engine.unlock();
    engine.unlock();
    expect(createContext).toHaveBeenCalledOnce();
    expect(fake.raw.resume).toHaveBeenCalledOnce();
  });

  it('tiene dos buses separados, efectos y música, conectados a la salida', () => {
    const { fake, engine } = setup();
    engine.unlock();
    const [effects, music] = fake.gains;
    expect(effects?.connect).toHaveBeenCalledWith(fake.destination);
    expect(music?.connect).toHaveBeenCalledWith(fake.destination);
    expect(effects?.gain.value).toBeGreaterThan(0);
    expect(music?.gain.value).toBeGreaterThan(0);
  });

  it('reproduce un efecto con un oscilador por nota conectado al bus de efectos', () => {
    const { fake, engine } = setup();
    engine.unlock();
    const effectsBus = fake.gains[0];
    engine.playEffect('close');

    expect(fake.oscillators).toHaveLength(EFFECTS.close.length);
    expect(fake.oscillators.map((osc) => osc.frequency.value)).toEqual(
      EFFECTS.close.map((note) => note.freq),
    );
    // Cada nota pasa por su envolvente y de ahí al bus de efectos.
    const envelopes = fake.gains.slice(2);
    expect(envelopes.every((env) => env.connect.mock.calls[0]?.[0] === effectsBus)).toBe(true);
    expect(fake.oscillators.every((osc) => osc.start.mock.calls.length === 1)).toBe(true);
  });

  it('respeta el retraso del efecto', () => {
    const { fake, engine } = setup();
    engine.unlock();
    engine.playEffect('tick', 0.5);
    expect(fake.oscillators[0]?.start).toHaveBeenCalledWith(0.5);
  });

  it('los deslizamientos de frecuencia van hasta la nota final', () => {
    const { fake, engine } = setup();
    engine.unlock();
    engine.playEffect('rejected');
    expect(fake.oscillators[0]?.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      110,
      expect.any(Number),
    );
  });

  it('con los efectos desactivados no suena ningún efecto', () => {
    const { fake, engine } = setup({ effects: false, music: true });
    engine.unlock();
    engine.playEffect('accepted');
    expect(fake.oscillators).toHaveLength(0);
    expect(fake.gains[0]?.gain.value).toBe(0);
  });

  it('cada nivel de rareza tiene su sonido de revelado y el de la Reliquia es distinto', () => {
    const sounds = (['siempre', 'ayer', 'retro', 'vintage', 'reliquia'] as const).map((tier) =>
      JSON.stringify(EFFECTS[revealEffect(tier)]),
    );
    expect(new Set(sounds).size).toBe(5);
  });

  describe('música', () => {
    it('pedida antes de interactuar, empieza al desbloquear', () => {
      const { fake, engine } = setup();
      engine.startMusic();
      expect(fake.oscillators).toHaveLength(0);
      engine.unlock();
      expect(fake.oscillators.length).toBeGreaterThan(0);
    });

    it('programa la melodía y el bajo del patrón en el bus de música', () => {
      const { fake, engine } = setup();
      engine.unlock();
      engine.startMusic();
      const musicBus = fake.gains[1];
      expect(fake.oscillators[0]?.frequency.value).toBeCloseTo(midiToFreq(THEME.melody[0]!));
      expect(fake.oscillators[1]?.frequency.value).toBeCloseTo(midiToFreq(THEME.bass[0]!));
      expect(fake.gains[2]?.connect).toHaveBeenCalledWith(musicBus);
    });

    it('sigue programando notas a medida que avanza el tiempo', () => {
      const { fake, engine } = setup();
      engine.unlock();
      engine.startMusic();
      const before = fake.oscillators.length;
      fake.raw.currentTime = stepDuration(THEME.bpm) * 4;
      vi.advanceTimersByTime(50);
      expect(fake.oscillators.length).toBeGreaterThan(before);
    });

    it('se detiene al pararla', () => {
      const { fake, engine } = setup();
      engine.unlock();
      engine.startMusic();
      engine.stopMusic();
      const count = fake.oscillators.length;
      fake.raw.currentTime = 10;
      vi.advanceTimersByTime(100);
      expect(fake.oscillators).toHaveLength(count);
    });

    it('desactivarla la para y volver a activarla la retoma si se había pedido', () => {
      const { fake, engine } = setup();
      engine.unlock();
      engine.startMusic();
      engine.setSettings({ effects: true, music: false });
      expect(fake.gains[1]?.gain.value).toBe(0);
      const count = fake.oscillators.length;
      fake.raw.currentTime = 10;
      vi.advanceTimersByTime(100);
      expect(fake.oscillators).toHaveLength(count);

      engine.setSettings({ effects: true, music: true });
      expect(fake.oscillators.length).toBeGreaterThan(count);
    });

    it('con la música desactivada no suena aunque se pida', () => {
      const { fake, engine } = setup({ effects: true, music: false });
      engine.unlock();
      engine.startMusic();
      expect(fake.oscillators).toHaveLength(0);
    });
  });
});
