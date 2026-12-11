import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Arrival } from './Arrival';
import { ARRIVAL_PAUSE_MS } from './travel';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Arrival', () => {
  it('muestra el año de destino y los años retrocedidos, y después sigue', async () => {
    const onDone = vi.fn();
    // Reto de 2026: 30 + 15 puntos llevan a 1981.
    render(<Arrival year={1981} yearsBack={45} onDone={onDone} />);
    expect(screen.getByText('1981')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Has retrocedido 45 años');
    expect(onDone).not.toHaveBeenCalled();
    // No se desvanece: al final de la pausa el año sigue entero (la pantalla final se monta a su alrededor).
    await act(() => vi.advanceTimersByTimeAsync(ARRIVAL_PAUSE_MS - 1));
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByText('1981').parentElement).not.toHaveStyle({ opacity: '0' });
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('con movimiento reducido sigue sin pausa', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    const onDone = vi.fn();
    render(<Arrival year={1981} yearsBack={45} onDone={onDone} />);
    expect(onDone).toHaveBeenCalledOnce();
  });
});
