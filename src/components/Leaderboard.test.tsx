import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Ranking, RankingPeriod } from '../game/types';
import { Leaderboard, type RowDetails } from './Leaderboard';
import { useLeaderboard } from './useLeaderboard';

const RANKING: Ranking = {
  period: 'day',
  from: '2030-03-12',
  to: '2030-03-12',
  total: 3,
  has_name: true,
  rows: [
    { position: 1, name: 'Jefazo', points: 30, me: false, id: 11 },
    { position: 2, name: 'Lucía', points: 20, me: true, id: 12 },
    { position: 3, name: 'Marta', points: 10, me: false, id: 13 },
  ],
  me: { position: 2, name: 'Lucía', points: 20, id: 12 },
};

function Harness({
  load,
  details,
}: {
  load: (period: RankingPeriod) => Promise<Ranking>;
  details?: (period: RankingPeriod) => RowDetails | undefined;
}) {
  // load no cambia: cada test monta el componente una sola vez.
  const state = useLeaderboard(load, true);
  return <Leaderboard state={state} details={details?.(state.period)} />;
}

const others: RowDetails = {
  canExpand: (row) => !row.me,
  render: (row) => <p>Respuestas de {row.name}</p>,
};

describe('Leaderboard', () => {
  it('sin details, las filas no son botones', async () => {
    render(<Harness load={() => Promise.resolve(RANKING)} />);
    const list = await screen.findByRole('list', { name: 'Ranking de hoy' });
    expect(within(list).queryAllByRole('button')).toHaveLength(0);
  });

  it('con details, las filas de los demás se despliegan con aria-expanded', async () => {
    const user = userEvent.setup();
    render(<Harness load={() => Promise.resolve(RANKING)} details={() => others} />);
    const list = await screen.findByRole('list', { name: 'Ranking de hoy' });

    // La propia no se despliega.
    expect(within(list).getAllByRole('button')).toHaveLength(2);
    const jefazo = within(list).getByRole('button', { name: /Jefazo/ });
    expect(jefazo).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Respuestas de Jefazo')).not.toBeInTheDocument();

    await user.click(jefazo);
    expect(jefazo).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByText('Respuestas de Jefazo').parentElement!;
    expect(jefazo).toHaveAttribute('aria-controls', panel.id);

    await user.click(jefazo);
    expect(jefazo).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Respuestas de Jefazo')).not.toBeInTheDocument();
  });

  it('quien lo usa decide en qué periodos se despliegan las filas', async () => {
    const user = userEvent.setup();
    const load = vi.fn((period: RankingPeriod) => Promise.resolve({ ...RANKING, period }));
    render(<Harness load={load} details={(period) => (period === 'day' ? others : undefined)} />);
    await screen.findByRole('list', { name: 'Ranking de hoy' });
    await user.click(screen.getByRole('button', { name: 'Semana' }));
    const week = await screen.findByRole('list', { name: 'Ranking de la semana' });
    expect(within(week).queryAllByRole('button')).toHaveLength(0);
    expect(load).toHaveBeenLastCalledWith('week');
  });
});
