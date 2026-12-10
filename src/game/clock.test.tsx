import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { secondsLeft, serverOffset, useServerNow } from './clock';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2030-03-12T09:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('serverOffset', () => {
  it('es positivo si el dispositivo va retrasado', () => {
    expect(serverOffset('2030-03-12T09:00:05Z')).toBe(5000);
  });

  it('es negativo si el dispositivo va adelantado', () => {
    expect(serverOffset('2030-03-12T08:59:30Z')).toBe(-30_000);
  });
});

describe('secondsLeft', () => {
  it('redondea hacia arriba y nunca es negativo', () => {
    expect(secondsLeft(10_000, 0)).toBe(10);
    expect(secondsLeft(10_000, 100)).toBe(10);
    expect(secondsLeft(10_000, 9_001)).toBe(1);
    expect(secondsLeft(10_000, 10_000)).toBe(0);
    expect(secondsLeft(10_000, 20_000)).toBe(0);
  });
});

describe('useServerNow', () => {
  it('usa la hora del servidor aunque el reloj del dispositivo esté mal', () => {
    // El dispositivo va 30 s adelantado.
    const { result } = renderHook(() => useServerNow(-30_000));
    expect(result.current).toBe(Date.parse('2030-03-12T08:59:30Z'));
  });

  it('avanza con el tiempo', () => {
    const { result } = renderHook(() => useServerNow(0, 200));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(Date.parse('2030-03-12T09:00:01Z'));
  });

  it('se actualiza al cambiar el desfase', () => {
    const { result, rerender } = renderHook(({ offset }) => useServerNow(offset), {
      initialProps: { offset: 0 },
    });
    rerender({ offset: 5000 });
    expect(result.current).toBe(Date.parse('2030-03-12T09:00:05Z'));
  });
});
