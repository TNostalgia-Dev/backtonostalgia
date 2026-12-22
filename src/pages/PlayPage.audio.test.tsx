// Efectos de sonido durante la partida (spec game-audio, tarea 10.2).
import { act, cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeAudioEngine } from '../test/fakeAudioEngine';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { travelScore } from '../audio/carSounds';
import { AUDIO_SETTINGS_KEY } from '../audio/settings';
import { renderApp } from '../test/renderApp';
import { READING_MS, waitForReading } from '../test/time';

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2030-03-12T09:00:00Z'));
  user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
  // Sin reducir movimiento, para que el viaje se anime (y suene).
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/**
 * Deja que se acabe el tiempo (ya no hay botón "Terminar") y que se enciendan
 * las estrellas. En dos pasos: dentro de un mismo act, React no pinta el
 * revelado hasta el final y sus temporizadores no llegarían a correr.
 */
async function timeUp() {
  await wait(READING_MS + 60_000 + 500);
  await screen.findByLabelText(/^Total del tema/);
  await wait(6000);
}
const input = () => screen.getByRole('textbox', { name: 'Tu respuesta' });

async function startGame(game = fakeGameApi()) {
  const audio = fakeAudioEngine();
  renderApp('/', fakeAuthApi(), game, audio);
  await user.click(await screen.findByRole('link', { name: 'Jugar' }));
  await screen.findByRole('heading', { level: 2, name: 'Frutas' });
  await waitForReading();
  // La cuenta de lectura tiene sus propios tests.
  audio.playEffect.mockClear();
  return audio;
}

const played = (audio: ReturnType<typeof fakeAudioEngine>) =>
  audio.playEffect.mock.calls.map(([name]) => name);

describe('efectos de sonido en la partida', () => {
  it('la cuenta de lectura pita en el 3, el 2 y el 1 y suena "¡YA!" al acabar', async () => {
    const audio = fakeAudioEngine();
    renderApp('/', fakeAuthApi(), fakeGameApi(), audio);
    await user.click(await screen.findByRole('link', { name: 'Jugar' }));
    await screen.findByRole('textbox', { name: 'Tu respuesta' });
    // Segundo a segundo, como en pantalla.
    for (let second = 0; second < 4; second += 1) await wait(1000);
    expect(played(audio)).toEqual(['count', 'count', 'count', 'go']);
  });

  it('al volver a una pregunta empezada no suena la cuenta', async () => {
    const game = fakeGameApi();
    await startGame(game);
    cleanup();
    await wait(10_000);
    const audio = fakeAudioEngine();
    renderApp('/jugar', fakeAuthApi(), game, audio);
    await screen.findByRole('heading', { level: 2, name: 'Frutas' });
    await wait(2000);
    expect(played(audio)).not.toContain('count');
    expect(played(audio)).not.toContain('go');
  });

  it('cada acierto de la pregunta suena un semitono más agudo', async () => {
    const audio = await startGame();
    const accepted = () => played(audio).filter((name) => name === 'accepted').length;
    for (const [i, answer] of ['kiwi', 'higo', 'azufaifa'].entries()) {
      await user.type(input(), `${answer}{Enter}`);
      await vi.waitFor(() => {
        expect(accepted()).toBe(i + 1);
      });
    }
    expect(audio.playEffect.mock.calls.filter(([name]) => name === 'accepted')).toEqual([
      ['accepted', 0],
      ['accepted', 1],
      ['accepted', 2],
    ]);
  });

  it('suena "aceptada" con una respuesta válida', async () => {
    const audio = await startGame();
    await user.type(input(), 'kiwi{Enter}');
    expect(played(audio)).toContain('accepted');
  });

  it('suena "rechazada" con una inválida o repetida', async () => {
    const audio = await startGame();
    await user.type(input(), 'nevera{Enter}');
    expect(played(audio)).toEqual(['rejected']);
    // La inválida vuelve al campo para corregirla.
    await screen.findByDisplayValue('nevera');
    await user.clear(input());
    await user.type(input(), 'kiwi{Enter}');
    await user.type(input(), 'kiwi{Enter}');
    expect(played(audio)).toEqual(['rejected', 'accepted', 'rejected']);
  });

  it('un tic por segundo en los últimos 10 s', async () => {
    const audio = await startGame();
    await wait(45_000);
    expect(played(audio)).not.toContain('tick');
    for (let second = 0; second < 10; second += 1) {
      await wait(1000);
    }
    expect(played(audio).filter((name) => name === 'tick').length).toBeGreaterThanOrEqual(5);
  });

  it('al cerrar suena el cierre, un destello por estrella y el de la mejor rareza (la Reliquia, distinto)', async () => {
    const audio = await startGame();
    await user.type(input(), 'kiwi{Enter}');
    await user.type(input(), 'azufaifa{Enter}');
    audio.playEffect.mockClear();
    await timeUp();
    await screen.findByText('¡Encontraste la Reliquia!');

    await vi.waitFor(() => {
      // Kiwi se enciende antes, con su destello; la Azufaifa es la mejor.
      expect(audio.playEffect.mock.calls).toEqual([
        ['close', undefined],
        ['star', 0],
        ['reveal-reliquia', undefined],
      ]);
    });
  });

  it('sin respuestas, solo suena el cierre', async () => {
    const audio = await startGame();
    audio.playEffect.mockClear();
    await timeUp();
    await screen.findByText(/La Reliquia era/);
    await vi.waitFor(() => {
      expect(played(audio)).toEqual(['close']);
    });
  });

  it('el viaje en el tiempo tiene su sonido', async () => {
    const audio = await startGame();
    await user.type(input(), 'kiwi{Enter}');
    await timeUp();
    // Cada salto suena, también entre preguntas, con la partitura de sus puntos.
    await user.click(await screen.findByRole('button', { name: 'Viajar' }));
    await vi.waitFor(() => {
      expect(audio.playCar).toHaveBeenCalledOnce();
    });
    // "Kiwi" es "ayer": 2 puntos.
    expect(audio.playCar).toHaveBeenCalledWith(travelScore(2, false));
  });

  it('sin respuestas no hay viaje ni su sonido', async () => {
    const audio = await startGame();
    await timeUp();
    await user.click(await screen.findByRole('button', { name: 'Siguiente tema' }));
    await wait(500);
    expect(audio.playCar).not.toHaveBeenCalled();
  });
});

describe('vibración en el salto (spec scene-car)', () => {
  let vibrate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'vibrate');
    localStorage.clear();
  });

  /** Las cinco frutas: 21 puntos, un salto largo que acaba en destello. */
  async function closeWithAllFruits() {
    for (const fruit of ['manzana', 'kiwi', 'higo', 'caqui', 'azufaifa']) {
      await user.type(input(), `${fruit}{Enter}`);
    }
    await timeUp();
  }

  it('vibra en el destello con el sonido activado', async () => {
    await startGame();
    await closeWithAllFruits();
    await user.click(await screen.findByRole('button', { name: 'Viajar' }));
    await wait(8000);
    expect(vibrate).toHaveBeenCalledOnce();
    expect(vibrate).toHaveBeenCalledWith([70, 40, 140]);
  });

  it('un salto de pocos años también vibra en el destello', async () => {
    await startGame();
    await user.type(input(), 'kiwi{Enter}');
    await timeUp();
    await user.click(await screen.findByRole('button', { name: 'Viajar' }));
    await wait(8000);
    expect(vibrate).toHaveBeenCalledOnce();
    expect(vibrate).toHaveBeenCalledWith([70, 40, 140]);
  });

  it('con el sonido desactivado no vibra', async () => {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify({ effects: false }));
    await startGame();
    await closeWithAllFruits();
    await user.click(await screen.findByRole('button', { name: 'Viajar' }));
    await wait(8000);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('sin vibración en el navegador, la pregunta 2 empieza igual', async () => {
    Reflect.deleteProperty(navigator, 'vibrate');
    await startGame();
    await closeWithAllFruits();
    await user.click(await screen.findByRole('button', { name: 'Viajar' }));
    await wait(8000);
    await waitForReading();
    expect(await screen.findByRole('heading', { level: 2, name: 'Colores' })).toBeInTheDocument();
  });

  it('una pregunta sin respuestas no vibra', async () => {
    await startGame();
    await timeUp();
    await user.click(await screen.findByRole('button', { name: 'Siguiente tema' }));
    await wait(2000);
    expect(vibrate).not.toHaveBeenCalled();
  });
});
