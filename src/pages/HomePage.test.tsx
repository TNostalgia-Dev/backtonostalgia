// Acción de la portada según el estado del día (spec daily-challenge).
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GameFailure } from '../game/gameApi';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { attempt, reveal, today } from '../test/gameData';
import { renderApp } from '../test/renderApp';

const DONE = {
  play: {
    started_at: '2030-03-12T09:00:00Z',
    completed_at: '2030-03-12T09:05:00Z',
    total_points: 30,
  },
};

function homeWith(overrides: Parameters<typeof today>[0]) {
  const game = fakeGameApi();
  game.getToday.mockResolvedValue(today(overrides));
  renderApp('/', fakeAuthApi(), game);
  return game;
}

describe('HomePage', () => {
  it('sin empezar el reto, ofrece "Jugar"', async () => {
    renderApp('/');
    expect(await screen.findByRole('link', { name: 'Jugar' })).toHaveAttribute('href', '/jugar');
  });

  it('con una pregunta en curso, ofrece "Seguir jugando"', async () => {
    homeWith({
      play: { started_at: '2030-03-12T09:00:00Z', completed_at: null, total_points: null },
      questions: [
        attempt({ status: 'open' }),
        { position: 2, status: 'pending' },
        { position: 3, status: 'pending' },
      ],
    });
    expect(await screen.findByRole('link', { name: 'Seguir jugando' })).toHaveAttribute(
      'href',
      '/jugar',
    );
    expect(screen.queryByRole('link', { name: 'Jugar' })).not.toBeInTheDocument();
  });

  it('con una pregunta revelada y otras por jugar, ofrece "Seguir jugando"', async () => {
    homeWith({
      play: { started_at: '2030-03-12T09:00:00Z', completed_at: null, total_points: null },
      questions: [
        attempt({ status: 'closed', reveal: reveal() }),
        { position: 2, status: 'pending' },
        { position: 3, status: 'pending' },
      ],
    });
    expect(await screen.findByRole('link', { name: 'Seguir jugando' })).toBeInTheDocument();
  });

  it('con el reto completado, ofrece "Ver tus resultados" en lugar de "Jugar"', async () => {
    homeWith(DONE);
    expect(await screen.findByRole('link', { name: 'Ver tus resultados' })).toHaveAttribute(
      'href',
      '/resultados',
    );
    expect(screen.queryByRole('link', { name: 'Jugar' })).not.toBeInTheDocument();
  });

  it('sin reto hoy, dice cuándo empieza el siguiente y no ofrece jugar', async () => {
    renderApp('/', fakeAuthApi(), fakeGameApi({ available: false }));
    expect(
      await screen.findByText(/Hoy no hay reto\. El siguiente empieza el/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Jugar' })).not.toBeInTheDocument();
  });

  it('mientras carga, muestra las reglas y un skeleton sin botón "Jugar"', async () => {
    const game = fakeGameApi();
    game.getToday.mockReturnValue(new Promise(() => undefined));
    renderApp('/', fakeAuthApi(), game);
    expect(await screen.findByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.getByText(/3 segundos para leer cada una/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Jugar' })).not.toBeInTheDocument();
  });

  it('si falla la conexión, permite reintentar', async () => {
    const game = fakeGameApi();
    game.getToday.mockRejectedValueOnce(new Error('red'));
    renderApp('/', fakeAuthApi(), game);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con el juego',
    );
    expect(screen.queryByRole('link', { name: 'Jugar' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('link', { name: 'Jugar' })).toBeInTheDocument();
  });

  it('muestra los errores del juego', async () => {
    const game = fakeGameApi();
    game.getToday.mockRejectedValueOnce(
      new GameFailure('Tu sesión ha caducado. Recarga la página.'),
    );
    renderApp('/', fakeAuthApi(), game);
    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión ha caducado.');
  });

  it('si no hay sesión, no pide el día y permite reintentar', async () => {
    const auth = fakeAuthApi();
    auth.ensurePlayer.mockRejectedValueOnce(new Error('sin red'));
    const game = fakeGameApi();
    renderApp('/', auth, game);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con el juego.',
    );
    expect(game.getToday).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('link', { name: 'Jugar' })).toBeInTheDocument();
  });
});
