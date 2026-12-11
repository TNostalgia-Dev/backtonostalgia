import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GameFailure } from '../game/gameApi';
import type { MyStats } from '../game/types';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { renderApp } from '../test/renderApp';

function stats(overrides: Partial<MyStats> = {}): MyStats {
  return {
    days_played: 12,
    average_points: 23.5,
    best_points: 45,
    best_date: '2026-03-12',
    furthest_year: 1981,
    current_streak: 3,
    best_streak: 7,
    found_by_tier: { siempre: 60, ayer: 31, retro: 18, vintage: 9, reliquia: 2 },
    ...overrides,
  };
}

function renderStats(value: MyStats) {
  const game = fakeGameApi();
  game.getMyStats.mockResolvedValue(value);
  renderApp('/estadisticas', fakeAuthApi(), game);
}

const stat = (label: string) => screen.getByText(label).nextElementSibling;

describe('StatsPage', () => {
  it('mientras cargan las estadísticas, muestra el skeleton y anuncia «Cargando…»', async () => {
    const game = fakeGameApi();
    game.getMyStats.mockReturnValue(new Promise(() => undefined));
    renderApp('/estadisticas', fakeAuthApi(), game);
    expect(await screen.findByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.queryByText('Días jugados')).not.toBeInTheDocument();
  });

  it('muestra días jugados, media, rachas, mejor puntuación con su año y año más antiguo', async () => {
    renderStats(stats());
    await screen.findByText('Días jugados');
    expect(stat('Días jugados')).toHaveTextContent('12');
    expect(stat('Puntuación media')).toHaveTextContent('23,5');
    expect(stat('Racha actual')).toHaveTextContent('3 días');
    expect(stat('Mejor racha')).toHaveTextContent('7 días');
    expect(stat('Mejor puntuación')).toHaveTextContent('45 → 1981');
    expect(stat('Año más antiguo')).toHaveTextContent('1981');
  });

  it('cuenta las respuestas encontradas de cada rareza, de la más rara a la más común', async () => {
    renderStats(stats());
    const list = await screen.findByRole('list', { name: 'Respuestas por rareza' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Reliquia2', 'Vintage9', 'Retro18', 'De ayer31', 'Lo de siempre60']);
    // Cada rareza con su estrella (como en la portada), sin los cuadrados de compartir.
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.dataset.tier),
    ).toEqual(['reliquia', 'vintage', 'retro', 'ayer', 'siempre']);
    expect(list.querySelectorAll('.reveal-star-dot')).toHaveLength(5);
    expect(list).not.toHaveTextContent(/[🟨🟩🟦🟪⬜]/u);
  });

  it('usa el singular con un día de racha', async () => {
    renderStats(stats({ current_streak: 1 }));
    await screen.findByText('Racha actual');
    expect(stat('Racha actual')).toHaveTextContent('1 día');
  });

  it('aplica el año mínimo al año más antiguo', async () => {
    renderStats(stats({ furthest_year: 1790 }));
    await screen.findByText('Año más antiguo');
    expect(stat('Año más antiguo')).toHaveTextContent('1800');
  });

  it('sin retos terminados, muestra una tarjeta que lleva al reto de hoy', async () => {
    renderStats(
      stats({
        days_played: 0,
        average_points: null,
        best_points: null,
        best_date: null,
        furthest_year: null,
        current_streak: 0,
        best_streak: 0,
      }),
    );
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Aún no hay estadísticas' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Termina tu primer reto para empezar tu racha.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al reto de hoy' })).toHaveAttribute('href', '/');
    expect(screen.queryByText('Días jugados')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Estadísticas' })).toHaveClass('sr-only');
  });

  it('sin identidad en este navegador, muestra la tarjeta sin pedir estadísticas', async () => {
    const auth = fakeAuthApi(null);
    const game = fakeGameApi();
    renderApp('/estadisticas', auth, game);

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Aún no hay estadísticas' }),
    ).toBeInTheDocument();
    expect(game.getMyStats).not.toHaveBeenCalled();
    expect(auth.ensurePlayer).not.toHaveBeenCalled();
  });

  it('muestra guiones si faltan datos', async () => {
    renderStats(stats({ average_points: null, best_points: null, furthest_year: null }));
    await screen.findByText('Puntuación media');
    expect(stat('Puntuación media')).toHaveTextContent('—');
    expect(stat('Mejor puntuación')).toHaveTextContent('—');
    expect(stat('Año más antiguo')).toHaveTextContent('—');
  });

  it('si falla, permite reintentar', async () => {
    const game = fakeGameApi();
    game.getMyStats.mockRejectedValueOnce(
      new GameFailure('Tu sesión ha caducado. Recarga la página.'),
    );
    game.getMyStats.mockResolvedValue(stats());
    renderApp('/estadisticas', fakeAuthApi(), game);
    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión ha caducado');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Días jugados')).toBeInTheDocument();
  });

  it('un error inesperado muestra un mensaje genérico', async () => {
    const game = fakeGameApi();
    game.getMyStats.mockRejectedValueOnce(new Error('red'));
    renderApp('/estadisticas', fakeAuthApi(), game);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se han podido cargar tus estadísticas.',
    );
  });
});
