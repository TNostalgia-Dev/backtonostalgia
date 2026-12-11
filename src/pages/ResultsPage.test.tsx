import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SETTLE_MOVE_MS } from '../game/ArrivalStage';
import { formatDuration } from '../game/clock';
import { GameFailure } from '../game/gameApi';
import type { DayResults, YearFact } from '../game/types';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { renderApp } from '../test/renderApp';
import { skipTime } from '../test/time';
import { SETTLE_DELAY_MS } from './ResultsPage';

const FACT: YearFact = {
  id: '1992-04',
  year: 1992,
  text: 'Barcelona acoge los Juegos Olímpicos de verano.',
  category: 'deporte',
  more_info: 'https://es.wikipedia.org/wiki/Juegos_Ol%C3%ADmpicos_de_Barcelona_1992',
  image: {
    path: '1992/1992-04-ab12cd34.webp',
    width: 960,
    height: 640,
    alt: 'Atletas en el estadio olímpico',
  },
};

function results(overrides: Partial<DayResults> = {}): DayResults {
  return {
    challenge_date: '2026-03-12',
    number: 12,
    provisional: false,
    completed_at: '2026-03-12T09:05:00Z',
    total_points: 45,
    fact: null,
    questions: [
      {
        position: 1,
        prompt: 'Frutas',
        points: 12,
        reliquia: 'Azufaifa',
        answers: [
          { label: 'Kiwi', tier: 'ayer', points: 2, percent: 40 },
          { label: 'Azufaifa', tier: 'reliquia', points: 10, percent: 3 },
        ],
      },
      { position: 2, prompt: 'Colores', points: 0, reliquia: 'Bermellón', answers: [] },
      {
        position: 3,
        prompt: 'Profesiones',
        points: 33,
        reliquia: 'Afilador',
        answers: [{ label: 'Juez', tier: 'vintage', points: 5, percent: 10 }],
      },
    ],
    ...overrides,
  };
}

function renderResults(dayResults: DayResults | null) {
  const game = fakeGameApi();
  game.getDayResults.mockResolvedValue(dayResults);
  renderApp('/resultados', fakeAuthApi(), game);
  return game;
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  // 2030-03-12 09:00 UTC; el siguiente reto (fakeGameApi) es a las 08:00 UTC del día 13.
  vi.setSystemTime(new Date('2030-03-12T09:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
  delete document.documentElement.dataset.era;
});

describe('ResultsPage', () => {
  it('mientras cargan los resultados, muestra el skeleton sin título visible', async () => {
    const game = fakeGameApi();
    game.getDayResults.mockReturnValue(new Promise(() => undefined));
    renderApp('/resultados', fakeAuthApi(), game);
    expect(await screen.findByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.getByRole('heading', { level: 1, name: 'Resultados' })).toHaveClass('sr-only');
  });

  it('muestra el año de destino y los años retrocedidos', async () => {
    renderResults(results());
    expect(await screen.findByLabelText('Has viajado a 1981')).toHaveTextContent('1981');
    expect(screen.getByText('Has retrocedido 45 años')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Reto #12' })).toBeInTheDocument();
  });

  it('no muestra el letrero', async () => {
    renderResults(results());
    await screen.findByLabelText('Has viajado a 1981');
    expect(screen.queryByText('Back to Nostalgia')).not.toBeInTheDocument();
  });

  it('tras la llegada, enseña el año antes de que lleguen los datos', async () => {
    const game = fakeGameApi();
    game.getDayResults.mockReturnValue(new Promise(() => undefined));
    renderApp(
      { pathname: '/resultados', state: { year: 1981, yearsBack: 45, date: '2026-03-12' } },
      fakeAuthApi(),
      game,
    );
    expect(await screen.findByLabelText('Has viajado a 1981')).toHaveTextContent('1981');
    expect(screen.getByText('Has retrocedido 45 años')).toBeInTheDocument();
    expect(screen.getByText('Años 80')).toBeInTheDocument();
    expect(document.documentElement.dataset.era).toBe('1980s');
    // Lo demás llega con los datos: sin skeleton mientras tanto.
    expect(screen.queryByText('Cargando…')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Compartir' })).not.toBeInTheDocument();
  });

  it('tras la llegada, el año sube y después aparecen el hecho y lo demás', async () => {
    const game = fakeGameApi();
    // Los datos se retienen hasta después de pintar el año, para medir desde que llegan.
    let deliver: (value: DayResults) => void = () => undefined;
    game.getDayResults.mockReturnValue(
      new Promise((resolve) => {
        deliver = resolve;
      }),
    );
    renderApp(
      { pathname: '/resultados', state: { year: 1992, yearsBack: 34, date: '2026-03-12' } },
      fakeAuthApi(),
      game,
    );
    expect(await screen.findByLabelText('Has viajado a 1992')).toBeInTheDocument();
    await act(async () => {
      deliver(results({ total_points: 34, fact: FACT }));
      await Promise.resolve();
    });
    // Con los datos ya aquí, el año sigue en el centro y sube antes de que entre el hecho.
    expect(screen.queryByRole('heading', { name: 'Qué pasaba en 1992' })).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(SETTLE_DELAY_MS + SETTLE_MOVE_MS - 50));
    expect(screen.queryByRole('heading', { name: 'Qué pasaba en 1992' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Compartir' })).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(50));
    expect(screen.getByRole('heading', { name: 'Qué pasaba en 1992' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Compartir' })).toBeInTheDocument();
  });

  it('tras la llegada y sin hecho, lo demás entra en cuanto llegan los datos', async () => {
    const game = fakeGameApi();
    game.getDayResults.mockResolvedValue(results());
    renderApp(
      { pathname: '/resultados', state: { year: 1981, yearsBack: 45, date: '2026-03-12' } },
      fakeAuthApi(),
      game,
    );
    expect(await screen.findByRole('button', { name: 'Compartir' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Qué pasaba en/ })).not.toBeInTheDocument();
  });

  it('la primera pantalla lleva a la partida, debajo', async () => {
    renderResults(results());
    const link = await screen.findByRole('link', { name: 'Tu partida' });
    expect(link).toHaveAttribute('href', '#tu-partida');
    expect(document.getElementById('tu-partida')).toContainElement(
      screen.getByRole('list', { name: 'Desglose por pregunta' }),
    );
  });

  it('usa el tema de la época del año de destino', async () => {
    renderResults(results());
    await screen.findByLabelText('Has viajado a 1981');
    expect(document.documentElement.dataset.era).toBe('1980s');
    expect(screen.getByText('Años 80')).toBeInTheDocument();
  });

  it('quita el tema al salir de la pantalla', async () => {
    renderResults(results());
    await screen.findByLabelText('Has viajado a 1981');
    await userEvent.click(screen.getByRole('link', { name: 'Privacidad' }));
    expect(document.documentElement.dataset.era).toBeUndefined();
  });

  it('muestra el hecho del año de destino con su imagen y "Más información", sin autor ni licencia', async () => {
    renderResults(results({ total_points: 34, fact: FACT }));
    const section = (await screen.findByRole('heading', { name: 'Qué pasaba en 1992' }))
      .parentElement!;
    expect(section).toHaveTextContent(FACT.text);
    const image = within(section).getByRole('img', { name: 'Atletas en el estadio olímpico' });
    expect(image).toHaveAttribute(
      'src',
      'https://supabase.test/storage/v1/object/public/year-facts/1992/1992-04-ab12cd34.webp',
    );
    // Va en la primera pantalla: no se carga en diferido.
    expect(image).not.toHaveAttribute('loading', 'lazy');
    expect(within(section).getByRole('link', { name: 'Más información' })).toHaveAttribute(
      'href',
      FACT.more_info,
    );
    expect(within(section).getByRole('link', { name: 'Más información' })).toHaveAttribute(
      'rel',
      'noreferrer',
    );
    expect(section).not.toHaveTextContent(/CC BY|licencia|autor/i);
  });

  it('reserva el hueco de la imagen con su proporción para que la página no salte', async () => {
    renderResults(results({ total_points: 34, fact: FACT }));
    const image = await screen.findByRole('img', { name: 'Atletas en el estadio olímpico' });
    expect(image.style.aspectRatio).toBe('960 / 640');
    expect(image).toHaveAttribute('width', '960');
    expect(image).toHaveAttribute('height', '640');
  });

  it('si la imagen no carga, muestra la ilustración de la categoría', async () => {
    renderResults(results({ total_points: 34, fact: FACT }));
    fireEvent.error(await screen.findByRole('img', { name: 'Atletas en el estadio olímpico' }));
    expect(await screen.findByRole('img', { name: 'Ilustración: deporte' })).toBeInTheDocument();
    expect(screen.getByText(FACT.text, { exact: false })).toBeInTheDocument();
  });

  it('un hecho sin imagen se muestra con la ilustración de su categoría', async () => {
    renderResults(
      results({ total_points: 34, fact: { ...FACT, image: null, category: 'musica' } }),
    );
    const section = (await screen.findByRole('heading', { name: 'Qué pasaba en 1992' }))
      .parentElement!;
    expect(within(section).getByRole('img', { name: 'Ilustración: música' })).toBeInTheDocument();
  });

  it('sin hecho para el año, no muestra el recuadro', async () => {
    renderResults(results({ total_points: 34, fact: null }));
    await screen.findByLabelText('Has viajado a 1992');
    expect(screen.queryByRole('heading', { name: /Qué pasaba en/ })).not.toBeInTheDocument();
  });

  it('muestra el desglose por pregunta con la rareza de cada respuesta', async () => {
    renderResults(results());
    const breakdown = await screen.findByRole('list', { name: 'Desglose por pregunta' });
    expect(screen.getByRole('heading', { name: 'Tu partida 45 puntos' })).toBeInTheDocument();
    const items = within(breakdown)
      .getAllByRole('listitem')
      .filter((li) => li.parentElement === breakdown);
    expect(items[0]).toHaveTextContent('1. Frutas+12');
    expect(items[0]).toHaveTextContent('Azufaifa Reliquia · +103 %');
    expect(items[0]).toHaveTextContent('Kiwi De ayer · +240 %');
    expect(items[2]).toHaveTextContent('3. Profesiones+33');
    // Sin emojis: la rareza la dicen el punto de color y el nombre del nivel.
    expect(breakdown).not.toHaveTextContent(/[🟨🟩🟦🟪⬜]/u);
    expect(items[1]).toHaveTextContent('Sin respuestas · La Reliquia era Bermellón');
  });

  it('muestra junto a cada respuesta el % de jugadores que la dieron', async () => {
    renderResults(results());
    const breakdown = await screen.findByRole('list', { name: 'Desglose por pregunta' });
    expect(within(breakdown).getByText('Kiwi', { exact: false }).closest('li')).toHaveTextContent(
      '40 %',
    );
    expect(
      within(breakdown).getByText('Azufaifa', { exact: false }).closest('li'),
    ).toHaveTextContent('3 %');
  });

  it('marca los porcentajes como provisionales mientras el día sigue abierto', async () => {
    renderResults(results({ provisional: true }));
    expect(await screen.findByText(/Son provisionales: el día sigue abierto/)).toBeInTheDocument();
  });

  it('con el día cerrado, los porcentajes no son provisionales', async () => {
    renderResults(results({ provisional: false }));
    await screen.findByRole('list', { name: 'Desglose por pregunta' });
    expect(screen.queryByText(/Son provisionales/)).not.toBeInTheDocument();
  });

  it('Compartir genera el texto sin spoilers con el enlace del juego', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    renderResults(results());
    await userEvent.click(await screen.findByRole('button', { name: 'Compartir' }));
    expect(writeText).toHaveBeenCalledWith(
      `Back to Nostalgia #12 ⏪ 1981 (−45 años)\n🟨🟩\n➖\n🟪\n${window.location.origin}`,
    );
    vi.unstubAllGlobals();
  });

  it('con 0 puntos se queda en el presente', async () => {
    renderResults(results({ total_points: 0 }));
    expect(await screen.findByLabelText('Has viajado a 2026')).toBeInTheDocument();
    expect(screen.getByText('Te has quedado en el presente.')).toBeInTheDocument();
  });

  it('avisa al llegar al límite de 1800 y muestra los años reales', async () => {
    renderResults(results({ total_points: 250 }));
    expect(await screen.findByLabelText('Has viajado a 1800')).toBeInTheDocument();
    expect(screen.getByText('Has retrocedido 250 años')).toBeInTheDocument();
    expect(screen.getByText(/Has llegado al límite del viaje/)).toHaveTextContent('1800');
    expect(document.documentElement.dataset.era).toBe('1800-1899');
    expect(screen.getByText('Siglo XIX')).toBeInTheDocument();
  });

  it('muestra la cuenta atrás hasta el siguiente reto', async () => {
    renderResults(results());
    expect(await screen.findByRole('timer')).toHaveTextContent('23 h 00 min 00 s');
  });

  it('cuando llega la hora, ofrece jugar el reto nuevo', async () => {
    renderResults(results());
    await screen.findByRole('timer');
    await skipTime(23 * 3600 * 1000);
    expect(screen.getByText('¡Ya hay un reto nuevo!')).toBeInTheDocument();
  });

  it('sin partida, vuelve a la portada', async () => {
    renderResults(null);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'El reto de hoy' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Resultados' })).not.toBeInTheDocument();
  });

  it('sin identidad en este navegador, vuelve a la portada sin pedir resultados', async () => {
    const auth = fakeAuthApi(null);
    const game = fakeGameApi();
    renderApp('/resultados', auth, game);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'El reto de hoy' }),
    ).toBeInTheDocument();
    expect(game.getDayResults).not.toHaveBeenCalled();
    expect(auth.ensurePlayer).not.toHaveBeenCalled();
  });

  it('con la partida a medias, vuelve a la portada', async () => {
    renderResults(results({ completed_at: null, total_points: null }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'El reto de hoy' }),
    ).toBeInTheDocument();
  });

  it('sin fecha, pide los resultados del día activo', async () => {
    const game = renderResults(results());
    await screen.findByLabelText('Has viajado a 1981');
    expect(game.getDayResults).toHaveBeenCalledOnce();
    expect(game.getDayResults.mock.calls[0]?.[0]).toBeUndefined();
  });

  it('con la fecha del reto jugado (tras el viaje), pide los resultados de ese día', async () => {
    const game = fakeGameApi();
    game.getDayResults.mockImplementation((date) =>
      Promise.resolve(date === '2026-03-11' ? results({ challenge_date: '2026-03-11' }) : null),
    );
    renderApp({ pathname: '/resultados', state: { date: '2026-03-11' } }, fakeAuthApi(), game);
    expect(await screen.findByLabelText('Has viajado a 1981')).toBeInTheDocument();
    expect(game.getDayResults).toHaveBeenCalledWith('2026-03-11');
  });

  it('si falla, permite reintentar', async () => {
    const game = fakeGameApi();
    game.getDayResults.mockRejectedValueOnce(
      new GameFailure('Tu sesión ha caducado. Recarga la página.'),
    );
    game.getDayResults.mockResolvedValue(results());
    renderApp('/resultados', fakeAuthApi(), game);
    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión ha caducado');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByLabelText('Has viajado a 1981')).toBeInTheDocument();
  });

  it('un error inesperado muestra un mensaje genérico', async () => {
    const game = fakeGameApi();
    game.getToday.mockRejectedValueOnce(new Error('red'));
    renderApp('/resultados', fakeAuthApi(), game);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se han podido cargar tus resultados.',
    );
  });
});

describe('formatDuration', () => {
  it.each([
    [5 * 3600_000 + 3 * 60_000 + 9000, '5 h 03 min 09 s'],
    [4 * 60_000 + 5000, '4 min 05 s'],
    [0, '0 min 00 s'],
    [-5000, '0 min 00 s'],
  ])('%i ms → %s', (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });
});
