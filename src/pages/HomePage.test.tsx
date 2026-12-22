// Acción de la portada según el estado del día (spec daily-challenge).
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameFailure } from '../game/gameApi';
import { MIN_YEAR } from '../domain/yearTravel';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { attempt, reveal, today } from '../test/gameData';
import { renderApp } from '../test/renderApp';
import { advance, skipTime } from '../test/time';

const DONE = {
  play: {
    started_at: '2030-03-12T09:00:00Z',
    completed_at: '2030-03-12T09:05:00Z',
    total_points: 30,
  },
};

const TAGLINE = '3 temas · 1 minuto por tema';

/** ¿Va a antes que b en el documento? El cielo (encima del coche) va antes que el suelo. */
function isBefore(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

function homeWith(overrides: Parameters<typeof today>[0]) {
  const game = fakeGameApi();
  game.getToday.mockResolvedValue(today(overrides));
  renderApp('/', fakeAuthApi(), game);
  return game;
}

describe('HomePage', () => {
  it('la primera pantalla tiene el lema, la acción y la pista para seguir bajando', async () => {
    renderApp('/');
    expect(
      screen.getByText(
        (_, el) =>
          el?.tagName === 'P' &&
          el.textContent ===
            '3 temas · 1 minuto por temacuanto más rara la respuesta, más atrás viajas',
      ),
    ).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Jugar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Cómo se juega/ })).toHaveAttribute(
      'href',
      '#como-se-juega',
    );
  });

  it('debajo explica cómo se juega, las rarezas y el viaje en el tiempo', () => {
    renderApp('/');
    for (const name of ['Cómo se juega', 'Las rarezas', 'El viaje en el tiempo']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    }
    expect(
      screen.getByText(
        /Cada día hay 3 temas\. Tienes 3 segundos para\s+leer cada uno y 1 minuto para escribir todo lo que se te ocurra que encaje\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^Solo sabrás si tus respuestas valen: su rareza la descubres/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Escribe todas las respuestas/)).not.toBeInTheDocument();
    const tiers = screen
      .getAllByRole('listitem')
      .filter((li) => li.closest('[aria-label="Rarezas"]'));
    expect(tiers.map((li) => li.textContent)).toEqual([
      'Lo de siempre1 punto',
      'De ayer2 puntos',
      'Retro3 puntos',
      'Vintage5 puntos',
      'Reliquia10 puntos',
    ]);
    expect(
      screen.getByText(`como mucho hasta ${String(MIN_YEAR)}`, { exact: false }),
    ).toBeInTheDocument();
  });

  it('la portada habla de temas y nunca de preguntas', async () => {
    renderApp('/');
    await screen.findByRole('link', { name: 'Jugar' });
    expect(document.body.textContent).not.toMatch(/pregunta/i);
  });

  it('en la primera visita, ofrece "Jugar" sin crear identidad ni consultar el día', async () => {
    const auth = fakeAuthApi(null);
    const game = fakeGameApi();
    renderApp('/', auth, game);

    expect(await screen.findByRole('link', { name: 'Jugar' })).toHaveAttribute('href', '/jugar');
    expect(auth.ensurePlayer).not.toHaveBeenCalled();
    expect(game.getToday).not.toHaveBeenCalled();
  });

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
    expect(screen.getByText(TAGLINE)).toBeInTheDocument();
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

  it('con el reto completado, la cuenta atrás sustituye al lema y va encima del botón', async () => {
    homeWith(DONE);
    const results = await screen.findByRole('link', { name: 'Ver tus resultados' });
    expect(screen.queryByText(TAGLINE)).not.toBeInTheDocument();
    expect(screen.queryByText(/cuanto más rara la respuesta/)).not.toBeInTheDocument();
    expect(isBefore(screen.getByRole('timer'), results)).toBe(true);
    // Las reglas siguen al hacer scroll.
    expect(screen.getByRole('heading', { level: 2, name: 'Cómo se juega' })).toBeInTheDocument();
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
    expect(screen.getByText(TAGLINE)).toBeInTheDocument();
    expect(screen.getByText(/3 segundos para\s+leer cada uno/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Jugar' })).not.toBeInTheDocument();
  });

  it('si falla la conexión, permite reintentar', async () => {
    const game = fakeGameApi();
    game.getToday.mockRejectedValueOnce(new Error('red'));
    renderApp('/', fakeAuthApi(), game);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No se ha podido conectar con el juego');
    expect(screen.queryByRole('link', { name: 'Jugar' })).not.toBeInTheDocument();
    // El mensaje va encima del coche y "Reintentar", debajo.
    expect(isBefore(alert, screen.getByRole('button', { name: 'Reintentar' }))).toBe(true);
    expect(screen.queryByText(TAGLINE)).not.toBeInTheDocument();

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
    auth.restorePlayer.mockRejectedValueOnce(new Error('sin red'));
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

describe('HomePage: cuenta atrás hasta el siguiente reto', () => {
  // 23 h hasta el siguiente reto (today(): 2030-03-13T08:00Z).
  const UNTIL_NEXT = 23 * 3600 * 1000;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2030-03-12T09:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('con el reto completado, muestra cuánto falta para el siguiente', async () => {
    homeWith(DONE);
    await screen.findByRole('link', { name: 'Ver tus resultados' });
    expect(screen.getByText(/El próximo reto empieza en/)).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('23 h 00 min 00 s');
  });

  it('sin el reto completado, no muestra la cuenta atrás', async () => {
    homeWith({});
    await screen.findByRole('link', { name: 'Jugar' });
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('con la partida a medias, no muestra la cuenta atrás', async () => {
    homeWith({
      play: { started_at: '2030-03-12T09:00:00Z', completed_at: null, total_points: null },
      questions: [
        attempt({ status: 'open' }),
        { position: 2, status: 'pending' },
        { position: 3, status: 'pending' },
      ],
    });
    await screen.findByRole('link', { name: 'Seguir jugando' });
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('sin reto hoy, no muestra la cuenta atrás', async () => {
    renderApp('/', fakeAuthApi(), fakeGameApi({ available: false }));
    await screen.findByText(/Hoy no hay reto/);
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('al llegar la hora, vuelve a consultar el día y ofrece "Jugar"', async () => {
    const game = fakeGameApi();
    game.getToday
      .mockResolvedValueOnce(today(DONE))
      .mockResolvedValueOnce(today({ server_now: '2030-03-13T08:00:01Z' }));
    renderApp('/', fakeAuthApi(), game);
    await screen.findByRole('timer');

    await skipTime(UNTIL_NEXT);
    expect(await screen.findByRole('link', { name: 'Jugar' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver tus resultados' })).not.toBeInTheDocument();
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(game.getToday).toHaveBeenCalledTimes(2);
  });

  it('si el servidor aún no ha abierto el reto nuevo, no vuelve a consultar', async () => {
    const game = fakeGameApi();
    game.getToday
      .mockResolvedValueOnce(today(DONE))
      .mockResolvedValueOnce(today({ ...DONE, server_now: '2030-03-13T08:00:01Z' }));
    renderApp('/', fakeAuthApi(), game);
    await screen.findByRole('timer');

    await skipTime(UNTIL_NEXT);
    await advance(60_000);
    expect(game.getToday).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('link', { name: 'Ver tus resultados' })).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('0 min 00 s');
  });
});
