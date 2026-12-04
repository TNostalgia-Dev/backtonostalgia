import { act, cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameFailure } from '../game/gameApi';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { renderApp } from '../test/renderApp';
import { waitForReading } from '../test/time';

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2030-03-12T09:00:00Z'));
  user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
});

afterEach(() => {
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const input = () => screen.getByRole('textbox', { name: 'Tu respuesta' });
const timer = () => screen.getByRole('timer');

/** Como el jugador: desde la portada, pulsando "Jugar". */
async function playFromHome(game = fakeGameApi(), auth = fakeAuthApi()) {
  renderApp('/', auth, game);
  await user.click(await screen.findByRole('link', { name: 'Jugar' }));
}

async function startGame() {
  const game = fakeGameApi();
  await playFromHome(game);
  await screen.findByRole('heading', { level: 2, name: 'Frutas' });
  return game;
}

describe('PlayPage', () => {
  describe('sin identidad en este navegador', () => {
    it('"Jugar" crea la identidad anónima y empieza la pregunta 1', async () => {
      const auth = fakeAuthApi(null);
      const game = fakeGameApi();
      renderApp('/', auth, game);
      const play = await screen.findByRole('link', { name: 'Jugar' });
      expect(auth.ensurePlayer).not.toHaveBeenCalled();

      await user.click(play);
      expect(await screen.findByRole('heading', { level: 2, name: 'Frutas' })).toBeInTheDocument();
      expect(auth.ensurePlayer).toHaveBeenCalledOnce();
      expect(game.startQuestion).toHaveBeenCalledExactlyOnceWith(1);
    });

    it('si no se puede crear la identidad, permite reintentar o volver al inicio', async () => {
      const auth = fakeAuthApi(null);
      auth.ensurePlayer.mockRejectedValueOnce(new Error('sin red'));
      const game = fakeGameApi();
      await playFromHome(game, auth);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No se ha podido conectar con el juego.',
      );
      expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
      expect(game.startQuestion).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Reintentar' }));
      expect(await screen.findByRole('heading', { level: 2, name: 'Frutas' })).toBeInTheDocument();
      expect(auth.ensurePlayer).toHaveBeenCalledTimes(2);
    });

    it('sin pulsar "Jugar", /jugar vuelve a la portada sin crear la identidad', async () => {
      const auth = fakeAuthApi(null);
      const game = fakeGameApi();
      renderApp('/jugar', auth, game);

      expect(
        await screen.findByRole('heading', { level: 1, name: 'El reto de hoy' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Jugar' })).toBeInTheDocument();
      expect(auth.ensurePlayer).not.toHaveBeenCalled();
      expect(game.getToday).not.toHaveBeenCalled();
    });

    it('sin reto hoy, tras crear la identidad vuelve a la portada y ve el aviso', async () => {
      const auth = fakeAuthApi(null);
      await playFromHome(fakeGameApi({ available: false }), auth);

      expect(await screen.findByText(/Hoy no hay reto/)).toBeInTheDocument();
      expect(auth.ensurePlayer).toHaveBeenCalledOnce();
      expect(screen.queryByRole('link', { name: 'Jugar' })).not.toBeInTheDocument();
    });
  });

  it('mientras llega la primera pregunta, muestra el skeleton y anuncia «Cargando…»', async () => {
    const game = fakeGameApi();
    game.startQuestion.mockReturnValue(new Promise(() => undefined));
    await playFromHome(game);
    expect(await screen.findByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.queryByRole('textbox', { name: 'Tu respuesta' })).not.toBeInTheDocument();
  });

  it('desde la portada, "Jugar" pide la pregunta 1 una sola vez', async () => {
    const game = await startGame();
    expect(game.startQuestion).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('sin pasar por la portada y con el día sin empezar, vuelve a la portada sin arrancar el reloj', async () => {
    const game = fakeGameApi();
    renderApp('/jugar', fakeAuthApi(), game);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'El reto de hoy' }),
    ).toBeInTheDocument();
    expect(game.startQuestion).not.toHaveBeenCalled();
  });

  it('lectura de 3 s con el campo deshabilitado y después 60 s para responder', async () => {
    await startGame();
    expect(screen.getByRole('heading', { level: 2, name: 'Frutas' })).toBeInTheDocument();
    expect(input()).toBeDisabled();
    expect(timer()).toHaveAccessibleName(/^Lectura: [23] segundos$/);

    await waitForReading();
    expect(input()).toBeEnabled();
    expect(timer()).toHaveAccessibleName(/^Tiempo para responder: (59|60) segundos$/);
  });

  it('avisa en los últimos 10 segundos', async () => {
    await startGame();
    // Margen de unos segundos: el reloj real también avanza (shouldAdvanceTime).
    await wait(3000 + 45_000);
    expect(timer()).not.toHaveAttribute('data-warning');
    await wait(7000);
    expect(timer()).toHaveAttribute('data-warning', 'true');
  });

  it('la cuenta atrás usa la hora del servidor aunque el dispositivo vaya adelantado', async () => {
    const game = fakeGameApi();
    // El servidor va 30 s por detrás del dispositivo.
    game.getToday.mockImplementation(async () => ({
      ...(await fakeGameApi().getToday()),
      server_now: '2030-03-12T08:59:30.000Z',
    }));
    game.startQuestion.mockResolvedValueOnce({
      ...(await fakeGameApi().startQuestion(1)),
      server_now: '2030-03-12T08:59:30.000Z',
      reading_ends_at: '2030-03-12T08:59:33.000Z',
      ends_at: '2030-03-12T09:00:33.000Z',
    });
    await playFromHome(game);
    await screen.findByRole('heading', { level: 2, name: 'Frutas' });
    expect(timer()).toHaveAccessibleName(/^Lectura: [23] segundos$/);
  });

  it('partida completa: responder, terminar, revelar, siguiente y viajar', async () => {
    const game = await startGame();
    await waitForReading();
    await user.type(input(), 'kiwi{Enter}');
    await user.type(input(), 'azufaifa{Enter}');
    expect(screen.getByRole('list', { name: 'Respuestas aceptadas' })).toHaveTextContent(
      'KiwiAzufaifa',
    );

    // "Terminar" antes de tiempo
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(await screen.findByLabelText('Total de la pregunta: 12 puntos')).toBeInTheDocument();
    expect(screen.getByText('¡Encontraste la Reliquia!')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Tus respuestas' })).toHaveTextContent('Azufaifa');

    // La pregunta 2 no empieza hasta pulsar "Siguiente"
    await wait(10_000);
    expect(game.startQuestion).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Colores' })).toBeInTheDocument();
    await waitForReading();
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(await screen.findByLabelText('Total de la pregunta: 0 puntos')).toBeInTheDocument();
    expect(screen.getByText(/La Reliquia era/)).toHaveTextContent('Bermellón');

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await waitForReading();
    await user.type(input(), 'juez{Enter}');
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(await screen.findByLabelText('Total de la pregunta: 5 puntos')).toBeInTheDocument();

    // 12 + 0 + 5 = 17 puntos: de 2030 a 2013.
    await user.click(screen.getByRole('button', { name: 'Viajar' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Viaje en el tiempo' }),
    ).toBeInTheDocument();
    await wait(4000);
    expect(await screen.findByLabelText('Has viajado a 2013')).toBeInTheDocument();
    // Resultados pide el reto que se acaba de jugar, no el del día activo.
    expect(game.getDayResults).toHaveBeenCalledWith('2030-03-12');
  });

  it('al terminar el reto de ayer en la gracia de las 09:00, ve sus resultados', async () => {
    const game = fakeGameApi();
    const getToday = game.getToday.getMockImplementation()!;
    const getDayResults = game.getDayResults.getMockImplementation()!;
    // El servidor da el reto de ayer mientras la partida sigue abierta…
    game.getToday.mockImplementation(async () => ({
      ...(await getToday()),
      challenge_date: '2030-03-11',
    }));
    // …y, ya completada, sin fecha devolvería el día nuevo (sin jugar).
    game.getDayResults.mockImplementation(async (date) => {
      const results = await getDayResults(date);
      return date === '2030-03-11' && results !== null
        ? { ...results, challenge_date: '2030-03-11' }
        : null;
    });
    await playFromHome(game);
    for (const button of ['Siguiente', 'Siguiente', 'Viajar']) {
      await screen.findByRole('heading', { level: 2 });
      await waitForReading();
      await user.click(screen.getByRole('button', { name: 'Terminar' }));
      await user.click(await screen.findByRole('button', { name: button }));
    }
    await wait(4000);
    expect(await screen.findByLabelText('Has viajado a 2030')).toBeInTheDocument();
    expect(game.getDayResults).toHaveBeenCalledWith('2030-03-11');
  });

  it('al acabarse el tiempo, la pregunta se cierra sola', async () => {
    const game = await startGame();
    await waitForReading();
    await user.type(input(), 'manzana{Enter}');
    await wait(60_000);
    expect(game.finishQuestion).toHaveBeenCalledOnce();
    expect(await screen.findByLabelText('Total de la pregunta: 1 puntos')).toBeInTheDocument();
  });

  it('si una respuesta llega tarde, la pregunta se cierra', async () => {
    const game = await startGame();
    await waitForReading();
    game.submitAnswer.mockResolvedValueOnce({ status: 'closed' });
    await user.type(input(), 'kiwi{Enter}');
    expect(await screen.findByRole('button', { name: 'Siguiente' })).toBeInTheDocument();
  });

  it('al recargar en mitad de una pregunta, continúa con el tiempo restante y sus respuestas', async () => {
    const game = await startGame();
    await wait(3000 + 17_000);
    await user.type(input(), 'kiwi{Enter}');

    // "Recarga": la app se monta de nuevo 15 s después.
    cleanup();
    await wait(15_000);
    renderApp('/jugar', fakeAuthApi(), game);

    expect(await screen.findByRole('heading', { level: 2, name: 'Frutas' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Respuestas aceptadas' })).toHaveTextContent('Kiwi');
    // 60 - 17 - 15 = 28 s (menos lo que tarda en escribir).
    expect(
      Number(/(\d+) segundos/.exec(timer().getAttribute('aria-label') ?? '')?.[1]),
    ).toBeGreaterThanOrEqual(27);
    expect(input()).toBeEnabled();
  });

  it('al volver con la pregunta caducada, muestra su revelado', async () => {
    const game = await startGame();
    await waitForReading();
    await user.type(input(), 'higo{Enter}');

    cleanup();
    await wait(5 * 60_000);
    renderApp('/jugar', fakeAuthApi(), game);

    expect(await screen.findByLabelText('Total de la pregunta: 3 puntos')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Tus respuestas' })).toHaveTextContent('Higo');
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeInTheDocument();
  });

  it('si ya jugó hoy, /jugar vuelve a la portada, que ofrece ver los resultados', async () => {
    const game = fakeGameApi();
    game.getToday.mockResolvedValue({
      ...(await fakeGameApi().getToday()),
      play: {
        started_at: '2030-03-12T09:00:00Z',
        completed_at: '2030-03-12T09:05:00Z',
        total_points: 30,
      },
    });
    renderApp('/jugar', fakeAuthApi(), game);
    expect(await screen.findByRole('link', { name: 'Ver tus resultados' })).toHaveAttribute(
      'href',
      '/resultados',
    );
    expect(screen.getByRole('heading', { level: 1, name: 'El reto de hoy' })).toBeInTheDocument();
    expect(screen.queryByText(/Ya has jugado el reto de hoy/)).not.toBeInTheDocument();
    expect(game.startQuestion).not.toHaveBeenCalled();
  });

  it('sin reto hoy, /jugar vuelve a la portada, que dice cuándo empieza el siguiente', async () => {
    renderApp('/jugar', fakeAuthApi(), fakeGameApi({ available: false }));
    expect(await screen.findByText(/Hoy no hay reto/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'El reto de hoy' })).toBeInTheDocument();
  });

  it('si falla la conexión al entrar desde la portada, permite reintentar', async () => {
    const game = fakeGameApi();
    renderApp('/', fakeAuthApi(), game);
    const play = await screen.findByRole('link', { name: 'Jugar' });
    game.getToday.mockRejectedValueOnce(new Error('red'));
    await user.click(play);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con el juego',
    );

    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Frutas' })).toBeInTheDocument();
    expect(game.startQuestion).toHaveBeenCalledOnce();
  });

  it('muestra los errores del juego', async () => {
    const game = fakeGameApi();
    game.startQuestion.mockRejectedValueOnce(new GameFailure('Ya has jugado el reto de hoy.'));
    await playFromHome(game);
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya has jugado el reto de hoy.');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();

    // Sin botón de inicio en la cabecera de /jugar, el error ofrece la salida.
    await user.click(screen.getByRole('link', { name: 'Volver al inicio' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'El reto de hoy' }),
    ).toBeInTheDocument();
  });

  it('si no hay sesión en /jugar, no pide el reto y permite reintentar', async () => {
    const auth = fakeAuthApi();
    auth.restorePlayer.mockRejectedValueOnce(new Error('sin red'));
    const game = fakeGameApi();
    renderApp('/jugar', auth, game);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con el juego.',
    );
    expect(game.getToday).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');

    // Con sesión y sin haber pulsado "Jugar", vuelve a la portada sin arrancar el reloj.
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('link', { name: 'Jugar' })).toBeInTheDocument();
    expect(game.startQuestion).not.toHaveBeenCalled();
  });
});
