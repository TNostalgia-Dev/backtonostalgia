import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthFailure, type AuthApi, type Player } from './authApi';
import { AuthContext, type AuthState, type AuthStatus } from './authContext';

interface AuthProviderProps {
  api: AuthApi;
  children: ReactNode;
}

/** Al montar, recupera la sesión guardada o crea una identidad anónima (spec player-account). */
export function AuthProvider({ api, children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [player, setPlayerState] = useState<Player | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.ensurePlayer().then(
      (current) => {
        if (active) {
          setPlayerState(current);
          setStatus('ready');
        }
      },
      (reason: unknown) => {
        if (active) {
          setError(
            reason instanceof AuthFailure
              ? reason.message
              : 'No se ha podido conectar con el juego.',
          );
          setStatus('error');
        }
      },
    );
    const unsubscribe = api.onPlayerChange((current) => {
      if (current !== null) {
        setPlayerState(current);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [api, attempt]);

  const setPlayer = useCallback((current: Player) => {
    setPlayerState(current);
    setStatus('ready');
  }, []);

  const retry = useCallback(() => {
    setError(null);
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ status, player, error, api, setPlayer, retry }),
    [status, player, error, api, setPlayer, retry],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
