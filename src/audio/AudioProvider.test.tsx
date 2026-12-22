import { cleanup, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeAudioEngine as fakeEngine } from '../test/fakeAudioEngine';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { renderApp } from '../test/renderApp';
import { AUDIO_SETTINGS_KEY } from './settings';

afterEach(() => {
  localStorage.clear();
});

const toggle = (name: string) => screen.getByRole('button', { name });

describe('AudioProvider y controles', () => {
  it('no desbloquea el audio hasta la primera interacción', () => {
    const engine = fakeEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), engine);
    expect(engine.unlock).not.toHaveBeenCalled();

    fireEvent.pointerDown(window);
    fireEvent.keyDown(window);
    expect(engine.unlock).toHaveBeenCalledOnce();
  });

  it('desbloquea antes de que el primer toque llegue a nadie', () => {
    const engine = fakeEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), engine);
    let unlocked = false;
    const listener = () => {
      unlocked = engine.unlock.mock.calls.length > 0;
    };
    document.addEventListener('pointerdown', listener);
    fireEvent.pointerDown(document.body);
    document.removeEventListener('pointerdown', listener);
    expect(unlocked).toBe(true);
  });

  it('hay un único interruptor, Sonido, que activa y silencia los efectos', async () => {
    const engine = fakeEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), engine);
    expect(toggle('Sonido')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'Música' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Efectos' })).not.toBeInTheDocument();

    await userEvent.click(toggle('Sonido'));
    expect(toggle('Sonido')).toHaveAttribute('aria-pressed', 'false');
    expect(engine.setSettings).toHaveBeenLastCalledWith({ effects: false });

    await userEvent.click(toggle('Sonido'));
    expect(toggle('Sonido')).toHaveAttribute('aria-pressed', 'true');
    expect(engine.setSettings).toHaveBeenLastCalledWith({ effects: true });
  });

  it('recuerda la elección al volver otro día', async () => {
    renderApp('/', fakeAuthApi(), fakeGameApi(), fakeEngine());
    await userEvent.click(toggle('Sonido'));
    expect(localStorage.getItem(AUDIO_SETTINGS_KEY)).toBe('{"effects":false}');

    // "Otro día": la app se monta de nuevo.
    cleanup();
    const engine = fakeEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), engine);
    expect(toggle('Sonido')).toHaveAttribute('aria-pressed', 'false');
    expect(engine.setSettings).toHaveBeenCalledWith({ effects: false });
  });

  it('con la música silenciada de antes, el sonido sigue activado', () => {
    localStorage.setItem(AUDIO_SETTINGS_KEY, '{"effects":true,"music":false}');
    const engine = fakeEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), engine);
    expect(toggle('Sonido')).toHaveAttribute('aria-pressed', 'true');
    expect(engine.setSettings).toHaveBeenCalledWith({ effects: true });
  });
});
