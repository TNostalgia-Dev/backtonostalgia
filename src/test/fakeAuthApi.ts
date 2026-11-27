import { vi } from 'vitest';
import type { AuthApi, Player } from '../auth/authApi';

export function anonymousPlayer(id = 'anon-1'): Player {
  return { id, email: null, pendingEmail: null, isAnonymous: true };
}

/** AuthApi en memoria para tests de componentes. */
export function fakeAuthApi(initial: Player = anonymousPlayer()) {
  let current = initial;
  let next = 2;
  return {
    ensurePlayer: vi.fn<AuthApi['ensurePlayer']>(() => Promise.resolve(current)),
    linkEmail: vi.fn<AuthApi['linkEmail']>((email) => {
      current = { ...current, pendingEmail: email };
      return Promise.resolve(current);
    }),
    signInWithEmail: vi.fn<AuthApi['signInWithEmail']>(() => Promise.resolve()),
    deleteAccount: vi.fn<AuthApi['deleteAccount']>(() => {
      current = anonymousPlayer(`anon-${String(next++)}`);
      return Promise.resolve(current);
    }),
    onPlayerChange: vi.fn<AuthApi['onPlayerChange']>(() => () => undefined),
  } satisfies AuthApi;
}

export type FakeAuthApi = ReturnType<typeof fakeAuthApi>;
