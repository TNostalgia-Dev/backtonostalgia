import { createContext, useContext } from 'react';
import type { AuthApi, Player } from './authApi';

export type AuthStatus = 'loading' | 'ready' | 'error';

export interface AuthState {
  /** 'ready' con player null: no hay identidad guardada en este navegador. */
  status: AuthStatus;
  player: Player | null;
  error: string | null;
  api: AuthApi;
  /** Devuelve la identidad, creando una anónima si no hay (al jugar o vincular un email). */
  ensurePlayer: () => Promise<Player>;
  /** Fija la identidad actual; null tras borrar los datos. */
  setPlayer: (player: Player | null) => void;
  /** Repite la carga de la sesión y, si se había pedido, la creación de la identidad. */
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
