import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reveal } from '../test/gameData';
import { StarReveal } from './StarReveal';
import { INTRO_MS } from './reveal';
import type { Reveal } from './types';

const THREE: Reveal = reveal({
  points: 14,
  answers: [
    { label: 'Pizza', tier: 'siempre', points: 1 },
    { label: 'Walkman', tier: 'retro', points: 3 },
    { label: 'Peseta', tier: 'reliquia', points: 10 },
  ],
  reliquia: 'Peseta',
  found_reliquia: true,
});

function show(data: Reveal, { resumed = false, onBest = vi.fn(), onStar = vi.fn() } = {}) {
  render(
    <StarReveal
      position={1}
      prompt="Cosas de los 90"
      reveal={data}
      resumed={resumed}
      onBest={onBest}
      onStar={onStar}
    >
      <button type="button">Viajar</button>
    </StarReveal>,
  );
  return onBest;
}

const viajar = () => screen.queryByRole('button', { name: 'Viajar' });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('StarReveal', () => {
  it('enciende de menos a más rara y al final muestra el titular y "Viajar"', async () => {
    const onBest = show(THREE);
    const lit = () =>
      [...document.querySelectorAll('.reveal-star[data-lit]')].map((el) => el.textContent);
    expect(viajar()).not.toBeInTheDocument();

    // Primero el escenario se despeja y el enunciado sube a su sitio.
    await act(() => vi.advanceTimersByTimeAsync(INTRO_MS - 50));
    expect(lit()).toEqual([]);
    await act(() => vi.advanceTimersByTimeAsync(350));
    expect(lit()).toEqual(['Pizza', 'Walkman']);
    expect(onBest).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(lit()).toHaveLength(3);
    expect(onBest).toHaveBeenCalledExactlyOnceWith('reliquia');
    expect(viajar()).toBeInTheDocument();
  });

  it('un destello por cada estrella normal, en orden, antes de la mejor', async () => {
    const onStar = vi.fn();
    const onBest = show(THREE, { onStar });
    await act(() => vi.advanceTimersByTimeAsync(INTRO_MS + 300));
    expect(onStar.mock.calls).toEqual([[0], [1]]);
    expect(onBest).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(onStar).toHaveBeenCalledTimes(2);
    expect(onBest).toHaveBeenCalledOnce();
  });

  it('completar el revelado de golpe no hace sonar los destellos que faltaban', async () => {
    const onStar = vi.fn();
    show(THREE, { onStar });
    await act(() => vi.advanceTimersByTimeAsync(INTRO_MS + 10));
    const before = onStar.mock.calls.length;
    fireEvent.keyDown(window, { key: 'Enter' });
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(onStar).toHaveBeenCalledTimes(before);
    expect(before).toBeLessThan(2);
  });

  it('al recargar no suena ningún destello', async () => {
    const onStar = vi.fn();
    show(THREE, { resumed: true, onStar });
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(onStar).not.toHaveBeenCalled();
  });

  it('con la Reliquia: titular "Reliquia" y "¡Encontraste la Reliquia!"', () => {
    show(THREE, { resumed: true });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Reliquia');
    // Nivel y puntos solo para el lector de pantalla: en pantalla no se escriben.
    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('sr-only');
    expect(screen.getByLabelText('Total del tema: 14 puntos')).toHaveClass('sr-only');
    expect(screen.getByText('¡Encontraste la Reliquia!')).toBeInTheDocument();
    expect(screen.getByLabelText('Total del tema: 14 puntos')).toHaveTextContent(
      '+14 puntos · 14 años atrás',
    );
  });

  it('sin la Reliquia, dice cuál era', () => {
    show(reveal({ reliquia: 'Bermellón' }), { resumed: true });
    expect(screen.getByText(/La Reliquia era/)).toHaveTextContent('La Reliquia era Bermellón');
  });

  it('el lector de pantalla tiene la lista con nivel y puntos desde el principio', () => {
    show(THREE);
    const list = screen.getByRole('list', { name: 'Tus respuestas' });
    expect(list).toHaveTextContent('Pizza: Lo de siempre, 1 punto');
    expect(list).toHaveTextContent('Peseta: Reliquia, 10 puntos');
    expect(screen.getByLabelText('Total del tema: 14 puntos')).toBeInTheDocument();
  });

  it('sin respuestas: ninguna estrella, "No has viajado", 0 puntos, la Reliquia y "Viajar"', async () => {
    const onBest = show(reveal({ points: 0, answers: [], reliquia: 'Azufaifa' }));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(document.querySelectorAll('.reveal-star')).toHaveLength(0);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('No has viajado');
    expect(screen.getByLabelText('Total del tema: 0 puntos')).toHaveTextContent('0 puntos');
    expect(screen.getByText(/La Reliquia era/)).toHaveTextContent('Azufaifa');
    expect(viajar()).toBeInTheDocument();
    expect(onBest).not.toHaveBeenCalled();
  });

  it('Enter completa el revelado antes de que acabe la secuencia', () => {
    show(THREE);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(document.querySelectorAll('.reveal-star[data-lit]')).toHaveLength(3);
    expect(viajar()).toBeInTheDocument();
  });

  it('pulsar la pantalla también lo completa', () => {
    show(THREE);
    fireEvent.click(screen.getByText('Cosas de los 90'));
    expect(viajar()).toBeInTheDocument();
  });

  it('al recargar sale todo encendido y sin sonido', () => {
    const onBest = show(THREE, { resumed: true });
    expect(document.querySelectorAll('.reveal-star[data-lit]')).toHaveLength(3);
    expect(viajar()).toBeInTheDocument();
    expect(onBest).not.toHaveBeenCalled();
  });

  it('con movimiento reducido sale todo encendido a la vez, con su sonido', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    const onBest = show(THREE);
    expect(document.querySelectorAll('.reveal-star[data-lit]')).toHaveLength(3);
    expect(viajar()).toBeInTheDocument();
    expect(onBest).toHaveBeenCalledExactlyOnceWith('reliquia');
    vi.unstubAllGlobals();
  });
});
