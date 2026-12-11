// Identidad del jugador con Supabase Auth (spec player-account; cambio
// cuenta-con-codigo, design.md, decisiones 4 y 6):
//   * la cuenta anónima se crea al empezar a jugar (signInAnonymously), no al
//     abrir el juego; supabase-js guarda la sesión en localStorage, así que el
//     navegador la recuerda;
//   * el código de cuenta lo crea la Edge Function account-code: la cuenta deja
//     de ser anónima sin cambiar de user_id y todas sus sesiones se revocan,
//     así que este dispositivo vuelve a entrar en seguida con el código;
//   * otro dispositivo entra escribiendo el código (email sintético y
//     contraseña, src/domain/accountCode.ts);
//   * borrar: delete_my_account y cerrar la sesión local, sin crear otra. La
//     cuenta ya no existe, así que primero se olvida la sesión guardada: sin
//     ella, signOut no pide /logout (Auth lo rechazaría con 403) y solo limpia
//     y avisa del cierre (SIGNED_OUT).
import { FunctionsHttpError, type User } from '@supabase/supabase-js';
import type { GameClient } from '../api/supabase';
import { accountCodeCredentials, normalizeAccountCode } from '../domain/accountCode';

export interface Player {
  id: string;
  /** La cuenta tiene código: se puede entrar en ella desde otros dispositivos. */
  hasCode: boolean;
}

export interface CreatedAccountCode {
  /** El código en formato XXXX-XXXX-XXXX-XXXX. Solo se puede ver ahora. */
  code: string;
  /**
   * El jugador con la sesión renovada, o null si no se pudo volver a entrar
   * con el código (por ejemplo, sin red): habrá que escribirlo para entrar.
   */
  player: Player | null;
}

export interface AuthApi {
  /** Devuelve el jugador de la sesión guardada, o null, sin crear ninguno. */
  restorePlayer(): Promise<Player | null>;
  /** Devuelve el jugador de la sesión guardada o crea uno anónimo. */
  ensurePlayer(): Promise<Player>;
  /** Crea (o sustituye) el código de cuenta del jugador de la sesión. */
  createAccountCode(): Promise<CreatedAccountCode>;
  /** Entra en la cuenta de un código, en lugar de la identidad actual. */
  signInWithCode(code: string): Promise<Player>;
  /** Borra la cuenta y sus datos y cierra la sesión, sin crear otra identidad. */
  deleteAccount(): Promise<void>;
  /** Avisa cuando cambia la sesión (por ejemplo, al caducar tras un código nuevo). */
  onPlayerChange(listener: (player: Player | null) => void): () => void;
}

export class AuthFailure extends Error {
  override name = 'AuthFailure';
}

export function toPlayer(user: User): Player {
  return { id: user.id, hasCode: !(user.is_anonymous ?? false) };
}

/** Error de Supabase Auth (AuthError) o equivalente. */
export interface AuthErrorLike {
  code?: string;
  status?: number;
  message: string;
}

export const INVALID_CODE_MESSAGE = 'Ese código no es válido.';
export const TOO_MANY_MESSAGE = 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.';
const GENERIC_MESSAGE = 'No se ha podido completar. Inténtalo de nuevo.';

/** Traduce los errores de Supabase Auth a mensajes para el jugador. */
export function authErrorMessage(error: AuthErrorLike): string {
  if (
    error.status === 429 ||
    error.code === 'over_request_rate_limit' ||
    error.code === 'too_many_requests'
  ) {
    return TOO_MANY_MESSAGE;
  }
  if (error.code === 'invalid_credentials') {
    return INVALID_CODE_MESSAGE;
  }
  return GENERIC_MESSAGE;
}

function fail(error: AuthErrorLike): never {
  throw new AuthFailure(authErrorMessage(error));
}

/**
 * @param forgetStoredSession borra la sesión guardada del cliente sin llamar
 *   al servidor (src/api/supabase.ts).
 */
export function createAuthApi(client: GameClient, forgetStoredSession: () => void): AuthApi {
  let pending: Promise<Player> | null = null;

  async function restorePlayer(): Promise<Player | null> {
    const { data } = await client.auth.getSession();
    return data.session === null ? null : toPlayer(data.session.user);
  }

  async function signInOrRestore(): Promise<Player> {
    const restored = await restorePlayer();
    if (restored !== null) {
      return restored;
    }
    const { data: signIn, error } = await client.auth.signInAnonymously();
    if (error !== null || signIn.user === null) {
      fail(error ?? { message: 'Sin usuario' });
    }
    return toPlayer(signIn.user);
  }

  function ensurePlayer(): Promise<Player> {
    // React (modo estricto) puede montar dos veces: una sola cuenta anónima.
    pending ??= signInOrRestore().finally(() => {
      pending = null;
    });
    return pending;
  }

  async function signInWithCode(code: string): Promise<Player> {
    const canonical = normalizeAccountCode(code);
    if (canonical === null) {
      throw new AuthFailure(INVALID_CODE_MESSAGE);
    }
    const { data, error } = await client.auth.signInWithPassword(accountCodeCredentials(canonical));
    if (error !== null) {
      fail(error);
    }
    return toPlayer(data.user);
  }

  return {
    restorePlayer,
    ensurePlayer,
    signInWithCode,

    async createAccountCode() {
      const result = await client.functions.invoke<{ code?: string }>('account-code', {
        method: 'POST',
      });
      // functions-js tipa el error como any.
      const error: unknown = result.error;
      if (error !== null && error !== undefined) {
        const status = error instanceof FunctionsHttpError ? (error.context as Response).status : 0;
        fail({ status, message: 'account-code' });
      }
      const code = result.data?.code;
      if (code === undefined) {
        fail({ message: 'Sin código' });
      }
      // Crear el código revoca todas las sesiones de la cuenta, también esta.
      try {
        return { code, player: await signInWithCode(code) };
      } catch {
        return { code, player: null };
      }
    },

    async deleteAccount() {
      const { error } = await client.rpc('delete_my_account');
      if (error !== null) {
        throw new AuthFailure('No se han podido borrar tus datos. Inténtalo de nuevo.');
      }
      forgetStoredSession();
      await client.auth.signOut({ scope: 'local' });
    },

    onPlayerChange(listener) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        listener(session === null ? null : toPlayer(session.user));
      });
      return () => {
        data.subscription.unsubscribe();
      };
    },
  };
}
