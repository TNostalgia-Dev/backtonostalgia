import { createContext, useContext } from 'react';
import type { AuthApi, Player } from './authApi';

export type AuthStatus = 'loading' | 'ready' | 'error';

export interface AuthState {
  status: AuthStatus;
  player: Player | null;
  error: string | null;
  api: AuthApi;
  setPlayer: (player: Player) => void;
  retry: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (auth === null) {
    throw new Error('useAuth necesita un <AuthProvider>');
  }
  return auth;
}
