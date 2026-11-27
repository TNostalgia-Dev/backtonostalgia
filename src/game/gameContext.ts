import { createContext, useContext } from 'react';
import type { GameApi } from './types';

export const GameApiContext = createContext<GameApi | null>(null);

export function useGameApi(): GameApi {
  const api = useContext(GameApiContext);
  if (api === null) {
    throw new Error('useGameApi necesita un <GameApiContext>');
  }
  return api;
}
