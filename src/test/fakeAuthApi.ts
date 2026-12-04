import { vi } from 'vitest';
import type { AuthApi, Player } from '../auth/authApi';

export function anonymousPlayer(id = 'anon-1'): Player {
  return { id, email: null, pendingEmail: null, isAnonymous: true };
}

/**
 * AuthApi en memoria para tests de componentes. Con `null`, el navegador no
 * tiene identidad guardada: ensurePlayer y linkEmail crean una anónima.
 */
export function fakeAuthApi(initial: Player | null = anonymousPlayer()) {
  let current = initial;
  let next = 1;
  function ensure(): Player {
    current ??= anonymousPlayer(`anon-new-${String(next++)}`);
    return current;
  }
  return {
    restorePlayer: vi.fn<AuthApi['restorePlayer']>(() => Promise.resolve(current)),
    ensurePlayer: vi.fn<AuthApi['ensurePlayer']>(() => Promise.resolve(ensure())),
    linkEmail: vi.fn<AuthApi['linkEmail']>((email) => {
      current = { ...ensure(), pendingEmail: email };
      return Promise.resolve(current);
    }),
    signInWithEmail: vi.fn<AuthApi['signInWithEmail']>(() => Promise.resolve()),
    deleteAccount: vi.fn<AuthApi['deleteAccount']>(() => {
      current = null;
      return Promise.resolve();
    }),
    onPlayerChange: vi.fn<AuthApi['onPlayerChange']>(() => () => undefined),
  } satisfies AuthApi;
}

export type FakeAuthApi = ReturnType<typeof fakeAuthApi>;
