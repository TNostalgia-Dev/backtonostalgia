import { renderHook, waitFor } from '@testing-library/react';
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

  it('sin autostart se queda en ready', async () => {
    const game = fakeGameApi();
    const { result } = renderHook(() => useGameMachine(game), { wrapper: StrictMode });
    await waitFor(() => {
      expect(result.current.view.phase).toBe('ready');
    });
    expect(game.startQuestion).not.toHaveBeenCalled();
  });
});
