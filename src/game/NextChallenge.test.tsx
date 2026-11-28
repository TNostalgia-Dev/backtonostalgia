import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextChallenge } from './NextChallenge';

const NOW = Date.parse('2030-03-12T09:00:00Z');

function renderNext(at: number, onReached?: () => void) {
  render(
    <MemoryRouter>
      <NextChallenge at={at} offset={0} onReached={onReached} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('NextChallenge', () => {
  it('muestra el tiempo que falta', () => {
    renderNext(NOW + 65_000);
    expect(screen.getByRole('timer')).toHaveTextContent('1 min 05 s');
  });

  it('sin onReached, al llegar a 0 ofrece jugar el reto nuevo', async () => {
    renderNext(NOW + 2000);
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByText('¡Ya hay un reto nuevo!')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jugar' })).toHaveAttribute('href', '/');
  });

  it('con onReached, lo llama una sola vez al cruzar 0 y se queda en 0', async () => {
    const onReached = vi.fn();
    renderNext(NOW + 2000, onReached);
    expect(onReached).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(onReached).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(onReached).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('timer')).toHaveTextContent('0 min 00 s');
    expect(screen.queryByText('¡Ya hay un reto nuevo!')).not.toBeInTheDocument();
  });

  it('con onReached, no lo llama si se monta con la hora ya pasada', async () => {
    const onReached = vi.fn();
    renderNext(NOW - 1000, onReached);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(onReached).not.toHaveBeenCalled();
    expect(screen.getByRole('timer')).toHaveTextContent('0 min 00 s');
  });
});
