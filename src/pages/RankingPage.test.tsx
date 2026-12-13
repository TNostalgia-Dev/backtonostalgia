import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GameFailure } from '../game/gameApi';
import type { Ranking, RankingRow } from '../game/types';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { renderApp } from '../test/renderApp';

function ranking(overrides: Partial<Ranking> = {}): Ranking {
  return {
    period: 'day',
    from: '2030-03-12',
    to: '2030-03-12',
    total: 3,
    has_name: true,
    rows: [
      { position: 1, name: 'David', points: 212, me: false },
      { position: 1, name: 'Lucía', points: 212, me: true },
      { position: 3, name: 'Marta', points: 180, me: false },
    ],
    me: { position: 1, name: 'Lucía', points: 212 },
    ...overrides,
  };
}

function renderRanking(value: Ranking = ranking()) {
  const game = fakeGameApi();
  game.getRanking.mockResolvedValue(value);
  renderApp('/ranking', fakeAuthApi(), game);
  return game;
}

const rowsOf = (list: HTMLElement) =>
  within(list)
    .getAllByRole('listitem')
    .map((li) => li.textContent);

describe('RankingPage', () => {
  it('sin identidad invita a jugar sin consultar el servidor ni crear una identidad', async () => {
    const game = fakeGameApi();
    const auth = renderApp('/ranking', fakeAuthApi(null), game);
    expect(
      await screen.findByText('Juega tu primer reto para ver el ranking.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir al reto de hoy' })).toHaveAttribute('href', '/');
    expect(game.getRanking).not.toHaveBeenCalled();
    expect(auth.ensurePlayer).not.toHaveBeenCalled();
  });

  it('muestra el título y las cuatro pestañas con «Hoy» seleccionada', async () => {
    const game = renderRanking();
    expect(await screen.findByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument();
    // Las pestañas aparecen cuando la primera respuesta confirma que tiene nombre.
    const tabs = within(await screen.findByRole('group', { name: 'Periodo' })).getAllByRole(
      'button',
    );
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Hoy', 'Semana', 'Mes', 'Histórico']);
    expect(screen.getByRole('button', { name: 'Hoy' })).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByRole('list', { name: 'Ranking de hoy' })).toBeInTheDocument();
    expect(game.getRanking).toHaveBeenCalledWith('day');
  });

  it('los empates comparten posición y la fila propia va destacada', async () => {
    renderRanking();
    const list = await screen.findByRole('list', { name: 'Ranking de hoy' });
    expect(rowsOf(list)).toEqual(['1David212 pts', '1Lucía (tú)212 pts', '3Marta180 pts']);
    const mine = within(list).getAllByRole('listitem')[1]!;
    expect(mine).toHaveAttribute('aria-current', 'true');
    expect(screen.getByText('3 jugadores en el ranking')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Tu posición' })).not.toBeInTheDocument();
  });

  it('fuera del top 100, añade la fila propia al final con su posición', async () => {
    const rows: RankingRow[] = Array.from({ length: 100 }, (_, i) => ({
      position: i + 1,
      name: `Jugador ${String(i + 1)}`,
      points: 500 - i,
      me: false,
    }));
    renderRanking(
      ranking({
        period: 'all',
        total: 400,
        rows,
        me: { position: 347, name: 'Lucía', points: 88 },
      }),
    );
    const mine = await screen.findByRole('list', { name: 'Tu posición' });
    expect(rowsOf(mine)).toEqual(['347Lucía (tú)88 pts']);
    expect(within(mine).getByRole('listitem')).toHaveAttribute('aria-current', 'true');
    expect(screen.getAllByRole('listitem', { current: true })).toHaveLength(1);
  });

  it('al cambiar de pestaña pide ese periodo y recuerda los ya cargados', async () => {
    const user = userEvent.setup();
    const game = renderRanking();
    await screen.findByRole('list', { name: 'Ranking de hoy' });
    game.getRanking.mockResolvedValue(ranking({ period: 'month' }));

    await user.click(screen.getByRole('button', { name: 'Mes' }));
    expect(screen.getByRole('button', { name: 'Mes' })).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByRole('list', { name: 'Ranking del mes' })).toBeInTheDocument();
    expect(game.getRanking).toHaveBeenLastCalledWith('month');

    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(await screen.findByRole('list', { name: 'Ranking de hoy' })).toBeInTheDocument();
    expect(game.getRanking).toHaveBeenCalledTimes(2);
  });

  it('sin nadie en el ranking de hoy, lo dice', async () => {
    renderRanking(ranking({ total: 0, rows: [], me: null }));
    expect(await screen.findByText('Aún no hay nadie en el ranking de hoy.')).toBeInTheDocument();
    expect(screen.queryByText(/jugadores en el ranking/)).not.toBeInTheDocument();
  });

  it('con nombre pero sin reto terminado hoy, lo indica', async () => {
    renderRanking(ranking({ me: null, rows: ranking().rows.map((r) => ({ ...r, me: false })) }));
    expect(await screen.findByText('Aún no has terminado el reto de hoy.')).toBeInTheDocument();
    expect(screen.queryByText('Ponte un nombre para ver el ranking.')).not.toBeInTheDocument();
  });

  it('sin nombre, solo invita a elegir nombre: ni pestañas, ni filas, ni total', async () => {
    const user = userEvent.setup();
    // Aunque el servidor devolviera filas, la pantalla no las enseña.
    renderRanking(
      ranking({
        has_name: false,
        me: null,
        total: 2,
        rows: [
          { position: 1, name: 'David', points: 212, me: false },
          { position: 2, name: 'Marta', points: 180, me: false },
        ],
      }),
    );
    expect(await screen.findByText('Ponte un nombre para ver el ranking.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Periodo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: /Ranking/ })).not.toBeInTheDocument();
    expect(screen.queryByText('David')).not.toBeInTheDocument();
    expect(screen.queryByText(/jugadores en el ranking/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Elegir nombre' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Tu cuenta' })).toBeInTheDocument();
  });

  it('con nombre, las pestañas siguen a la vista mientras carga otro periodo', async () => {
    const user = userEvent.setup();
    const game = renderRanking();
    await screen.findByRole('list', { name: 'Ranking de hoy' });
    game.getRanking.mockReturnValue(new Promise(() => undefined));
    await user.click(screen.getByRole('button', { name: 'Semana' }));
    expect(screen.getByRole('group', { name: 'Periodo' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
  });

  it('mientras carga, muestra el skeleton y anuncia «Cargando…»', async () => {
    const game = fakeGameApi();
    game.getRanking.mockReturnValue(new Promise(() => undefined));
    renderApp('/ranking', fakeAuthApi(), game);
    expect(await screen.findByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.queryByRole('list', { name: 'Ranking de hoy' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Periodo' })).not.toBeInTheDocument();
  });

  it('si falla, muestra el error y «Reintentar» repite la consulta', async () => {
    const user = userEvent.setup();
    const game = fakeGameApi();
    game.getRanking.mockRejectedValueOnce(
      new GameFailure('No se ha podido conectar con el juego.'),
    );
    game.getRanking.mockResolvedValueOnce(ranking());
    renderApp('/ranking', fakeAuthApi(), game);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se ha podido conectar con el juego.',
    );
    expect(screen.queryByRole('group', { name: 'Periodo' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('list', { name: 'Ranking de hoy' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Periodo' })).toBeInTheDocument();
    expect(game.getRanking).toHaveBeenCalledTimes(2);
  });
});
