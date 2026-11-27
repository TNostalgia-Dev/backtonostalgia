import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ARRIVAL_PAUSE_MS, travelDuration } from './travel';
import { TravelAnimation } from './TravelAnimation';

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: reduce && query.includes('reduce'), media: query })),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  mockReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const year = () => Number(screen.getByTestId('travel-year').textContent);

describe('TravelAnimation', () => {
  it('cuenta hacia atrás desde el año del reto hasta el de destino', () => {
    const onDone = vi.fn();
    render(<TravelAnimation fromYear={2026} points={45} onDone={onDone} />);
    expect(year()).toBe(2026);
    expect(screen.getByRole('status')).toHaveTextContent('Viajando a 1981');

    act(() => {
      vi.advanceTimersByTime(travelDuration(45) / 2);
    });
    expect(year()).toBeLessThan(2026);
    expect(year()).toBeGreaterThan(1981);

    act(() => {
      vi.advanceTimersByTime(travelDuration(45) / 2 + 50);
    });
    expect(year()).toBe(1981);
    expect(onDone).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(ARRIVAL_PAUSE_MS);
    });
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('se detiene en el año mínimo', () => {
    render(<TravelAnimation fromYear={2026} points={500} onDone={vi.fn()} />);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(year()).toBe(1850);
  });

  it('con 0 puntos se queda en el año actual', () => {
    const onDone = vi.fn();
    render(<TravelAnimation fromYear={2026} points={0} onDone={onDone} />);
    act(() => {
      vi.advanceTimersByTime(travelDuration(0) + ARRIVAL_PAUSE_MS + 100);
    });
    expect(year()).toBe(2026);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('con prefers-reduced-motion no anima y pasa directamente a la pantalla final', () => {
    mockReducedMotion(true);
    const onDone = vi.fn();
    render(<TravelAnimation fromYear={2026} points={45} onDone={onDone} />);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('se puede saltar', async () => {
    vi.useRealTimers();
    const onDone = vi.fn();
    render(<TravelAnimation fromYear={2026} points={45} onDone={onDone} />);
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }));
    expect(onDone).toHaveBeenCalled();
  });

  it('la duración crece con los años, entre 1 y 3 segundos', () => {
    expect(travelDuration(0)).toBe(1000);
    expect(travelDuration(45)).toBe(1900);
    expect(travelDuration(500)).toBe(3000);
  });
});
