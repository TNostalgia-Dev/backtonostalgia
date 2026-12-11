import { vi } from 'vitest';
import { AuthFailure, INVALID_CODE_MESSAGE, type AuthApi, type Player } from '../auth/authApi';
import { formatAccountCode, normalizeAccountCode } from '../domain/accountCode';

export function anonymousPlayer(id = 'anon-1'): Player {
  return { id, hasCode: false };
}

/** El código que da siempre el doble, salvo que se cambie con `nextCode`. */
export const FAKE_CODE = 'K3P7-QX2M-9ABC-DEFG';

/**
 * AuthApi en memoria para tests de componentes. Con `null`, el navegador no
 * tiene identidad guardada: ensurePlayer crea una anónima. Los códigos creados
 * se recuerdan para signInWithCode.
 */
export function fakeAuthApi(initial: Player | null = anonymousPlayer()) {
  let current = initial;
  let next = 1;
  /** Código canónico → jugador. */
  const codes = new Map<string, Player>();
  const state = { nextCode: FAKE_CODE };

  function ensure(): Player {
    current ??= anonymousPlayer(`anon-new-${String(next++)}`);
    return current;
  }

  const api = {
    restorePlayer: vi.fn<AuthApi['restorePlayer']>(() => Promise.resolve(current)),
    ensurePlayer: vi.fn<AuthApi['ensurePlayer']>(() => Promise.resolve(ensure())),
    createAccountCode: vi.fn<AuthApi['createAccountCode']>(() => {
      if (current === null) return Promise.reject(new AuthFailure('Sin sesión'));
      current = { ...current, hasCode: true };
      // Un código nuevo sustituye a los anteriores de la misma cuenta.
      for (const [code, player] of codes) {
        if (player.id === current.id) codes.delete(code);
      }
      codes.set(normalizeAccountCode(state.nextCode) ?? state.nextCode, current);
      return Promise.resolve({
        code: formatAccountCode(normalizeAccountCode(state.nextCode) ?? state.nextCode),
        player: current,
      });
    }),
    signInWithCode: vi.fn<AuthApi['signInWithCode']>((code) => {
      const player = codes.get(normalizeAccountCode(code) ?? '');
      if (player === undefined) return Promise.reject(new AuthFailure(INVALID_CODE_MESSAGE));
      current = player;
      return Promise.resolve(player);
    }),
    deleteAccount: vi.fn<AuthApi['deleteAccount']>(() => {
      if (current !== null) {
        for (const [code, player] of codes) {
          if (player.id === current.id) codes.delete(code);
        }
      }
      current = null;
      return Promise.resolve();
    }),
    onPlayerChange: vi.fn<AuthApi['onPlayerChange']>(() => () => undefined),
  } satisfies AuthApi;

  return Object.assign(api, {
    /** Cambia el código que dará la próxima llamada a createAccountCode. */
    setNextCode(code: string) {
      state.nextCode = code;
    },
    /** Registra un código existente de otra cuenta (otro dispositivo). */
    addCode(code: string, player: Player) {
      codes.set(normalizeAccountCode(code) ?? code, player);
    },
  });
}

export type FakeAuthApi = ReturnType<typeof fakeAuthApi>;
