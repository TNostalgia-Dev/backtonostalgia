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

  it('efectos y música se activan y desactivan por separado', async () => {
    const engine = fakeEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), engine);
    expect(toggle('Efectos')).toHaveAttribute('aria-pressed', 'true');
    expect(toggle('Música')).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(toggle('Música'));
    expect(toggle('Música')).toHaveAttribute('aria-pressed', 'false');
    expect(toggle('Efectos')).toHaveAttribute('aria-pressed', 'true');
    expect(engine.setSettings).toHaveBeenLastCalledWith({ effects: true, music: false });
  });

  it('recuerda la elección al volver otro día', async () => {
    renderApp('/', fakeAuthApi(), fakeGameApi(), fakeEngine());
    await userEvent.click(toggle('Música'));
    expect(localStorage.getItem(AUDIO_SETTINGS_KEY)).toBe('{"effects":true,"music":false}');

    // "Otro día": la app se monta de nuevo.
    cleanup();
    const engine = fakeEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), engine);
    expect(toggle('Música')).toHaveAttribute('aria-pressed', 'false');
    expect(toggle('Efectos')).toHaveAttribute('aria-pressed', 'true');
    expect(engine.setSettings).toHaveBeenCalledWith({ effects: true, music: false });
  });

  it('la portada pide música y al empezar a jugar se detiene', async () => {
    const engine = fakeEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), engine);
    expect(engine.startMusic).toHaveBeenCalled();

    await userEvent.click(await screen.findByRole('link', { name: 'Jugar' }));
    expect(engine.stopMusic).toHaveBeenCalled();
  });
});
