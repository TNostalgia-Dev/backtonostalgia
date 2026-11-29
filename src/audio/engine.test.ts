import { describe, expect, it, vi } from 'vitest';
import { fakeAudioContext } from '../test/fakeAudioContext';
import { EFFECTS, revealEffect } from './effects';
import { createAudioEngine } from './engine';

function setup(settings = { effects: true }) {
  const fake = fakeAudioContext();
  const createContext = vi.fn(() => fake.context);
  const engine = createAudioEngine(createContext, settings);
  return { fake, createContext, engine };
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

  it('tiene un único bus, el de efectos, conectado a la salida', () => {
    const { fake, engine } = setup();
    engine.unlock();
    expect(fake.gains).toHaveLength(1);
    const [effects] = fake.gains;
    expect(effects?.connect).toHaveBeenCalledWith(fake.destination);
    expect(effects?.gain.value).toBeGreaterThan(0);
  });

  it('silenciar el sonido corta la ganancia del bus y volver a activarlo la recupera', () => {
    const { fake, engine } = setup();
    engine.unlock();
    engine.setSettings({ effects: false });
    expect(fake.gains[0]?.gain.value).toBe(0);
    engine.setSettings({ effects: true });
    expect(fake.gains[0]?.gain.value).toBeGreaterThan(0);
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
    const envelopes = fake.gains.slice(1);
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
    const { fake, engine } = setup({ effects: false });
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
});
