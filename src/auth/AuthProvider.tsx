import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AuthFailure, type AuthApi, type Player } from './authApi';
import { AuthContext, type AuthState, type AuthStatus } from './authContext';

interface AuthProviderProps {
  api: AuthApi;
  children: ReactNode;
}

function failureMessage(reason: unknown): string {
  return reason instanceof AuthFailure ? reason.message : 'No se ha podido conectar con el juego.';
}

/**
 * Al montar, recupera la sesión guardada sin crear ninguna identidad. La
 * identidad anónima se crea con ensurePlayer(), al empezar a jugar o al
 * vincular un email (spec player-account).
 */
export function AuthProvider({ api, children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [player, setPlayerState] = useState<Player | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Se pidió una identidad (ensurePlayer): "Reintentar" debe volver a crearla.
  const wanted = useRef(false);

  useEffect(() => {
    let active = true;
    api
      .restorePlayer()
      .then((restored) => (restored === null && wanted.current ? api.ensurePlayer() : restored))
      .then(
        (current) => {
          if (active) {
            setPlayerState(current);
            setStatus('ready');
          }
        },
        (reason: unknown) => {
          if (active) {
            setError(failureMessage(reason));
            setStatus('error');
          }
        },
      );
    const unsubscribe = api.onPlayerChange((current) => {
      setPlayerState(current);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [api, attempt]);

  const ensurePlayer = useCallback(async () => {
    wanted.current = true;
    try {
      const current = await api.ensurePlayer();
      setPlayerState(current);
      setError(null);
      setStatus('ready');
      return current;
    } catch (reason) {
      setError(failureMessage(reason));
      setStatus('error');
      throw reason;
    }
  }, [api]);

  const setPlayer = useCallback((current: Player | null) => {
    if (current === null) {
      wanted.current = false;
    }
    setPlayerState(current);
    setStatus('ready');
  }, []);

  const retry = useCallback(() => {
    setError(null);
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ status, player, error, api, ensurePlayer, setPlayer, retry }),
    [status, player, error, api, ensurePlayer, setPlayer, retry],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
