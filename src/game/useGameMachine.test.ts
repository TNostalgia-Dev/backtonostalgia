import { act, renderHook, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';
import { fakeGameApi } from '../test/fakeGameApi';
import { useGameMachine } from './useGameMachine';

describe('useGameMachine', () => {
  it('con autostart pide la pregunta 1 una sola vez, también con StrictMode', async () => {
    const game = fakeGameApi();
    const { result } = renderHook(() => useGameMachine(game, true, true), { wrapper: StrictMode });
    await waitFor(() => {
      expect(result.current.view.phase).toBe('question');
    });
    expect(game.startQuestion).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('el fin del tiempo cierra la pregunta una sola vez y la añade al historial', async () => {
    const game = fakeGameApi();
    const { result } = renderHook(() => useGameMachine(game, true, true));
    await waitFor(() => {
      expect(result.current.view.phase).toBe('question');
    });
    // El reloj de la vista llama a finish en cada render tras el cierre.
    await act(async () => {
      await Promise.all([result.current.actions.finish(), result.current.actions.finish()]);
    });
    expect(game.finishQuestion).toHaveBeenCalledOnce();
    expect(result.current.view.phase).toBe('reveal');
    expect(result.current.closed).toEqual([{ position: 1, points: 0, bestTier: null }]);
  });

  it('sin autostart se queda en ready', async () => {
    const game = fakeGameApi();
    const { result } = renderHook(() => useGameMachine(game), { wrapper: StrictMode });
    await waitFor(() => {
      expect(result.current.view.phase).toBe('ready');
    });
    expect(game.startQuestion).not.toHaveBeenCalled();
  });
});
