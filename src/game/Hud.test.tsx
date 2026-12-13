import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Hud } from './Hud';
import { MIN_YEAR } from '../domain/yearTravel';

const mark = (n: number) =>
  screen.getByRole('listitem', { name: new RegExp(`^Tema ${String(n)}:`) });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Hud', () => {
  it('con movimiento reducido, el año cambia de golpe tras el salto', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    const closed = [{ position: 1, points: 14, bestTier: 'retro' as const }];
    const { rerender } = render(
      <Hud challengeYear={2026} closed={closed} current={1} revealing={1} />,
    );
    expect(screen.getByTestId('hud-year')).toHaveTextContent('2026');
    rerender(<Hud challengeYear={2026} closed={closed} current={1} revealing={null} />);
    // Motion pinta el valor en el siguiente fotograma, sin pasar por los intermedios.
    await waitFor(() => {
      expect(screen.getByTestId('hud-year')).toHaveTextContent('2012');
    });
  });

  it('el año límite del viaje es MIN_YEAR', () => {
    render(
      <Hud
        challengeYear={2026}
        closed={[{ position: 1, points: 500, bestTier: 'reliquia' }]}
        current={2}
        revealing={null}
      />,
    );
    expect(screen.getByTestId('hud-year')).toHaveTextContent(String(MIN_YEAR));
  });

  it('al empezar: el año del reto, 0 puntos y la primera marca en curso', () => {
    render(<Hud challengeYear={2026} closed={[]} current={1} revealing={null} />);
    expect(screen.getByTestId('hud-year')).toHaveTextContent('2026');
    expect(screen.getByTestId('hud-points')).toHaveTextContent('0');
    expect(mark(1)).toHaveAttribute('data-state', 'current');
    expect(mark(2)).toHaveAttribute('data-state', 'pending');
  });

  it('tras el salto de una pregunta de 14 puntos: 2012, 14 y la primera marca coloreada', () => {
    render(
      <Hud
        challengeYear={2026}
        closed={[{ position: 1, points: 14, bestTier: 'retro' }]}
        current={2}
        revealing={null}
      />,
    );
    expect(screen.getByTestId('hud-year')).toHaveTextContent('2012');
    expect(screen.getByTestId('hud-points')).toHaveTextContent('14');
    expect(mark(1)).toHaveAttribute('data-state', 'retro');
    expect(screen.getByRole('list', { name: 'Temas' })).toBeInTheDocument();
    expect(mark(1)).toHaveAccessibleName('Tema 1: Retro');
    expect(mark(2)).toHaveAttribute('data-state', 'current');
  });

  it('en el revelado, la pregunta revelada aún no descuenta ni se colorea', () => {
    render(
      <Hud
        challengeYear={2026}
        closed={[{ position: 1, points: 14, bestTier: 'retro' }]}
        current={1}
        revealing={1}
      />,
    );
    expect(screen.getByTestId('hud-year')).toHaveTextContent('2026');
    expect(mark(1)).toHaveAttribute('data-state', 'current');
  });

  it('una pregunta sin aciertos deja su marca apagada', () => {
    render(
      <Hud
        challengeYear={2026}
        closed={[{ position: 1, points: 0, bestTier: null }]}
        current={2}
        revealing={null}
      />,
    );
    expect(mark(1)).toHaveAttribute('data-state', 'empty');
  });
});
