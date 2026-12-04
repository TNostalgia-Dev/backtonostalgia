// Identidad del jugador con Supabase Auth (spec player-account; design.md,
// decisión 9):
//   * la cuenta anónima se crea al empezar a jugar o al vincular un email
//     (signInAnonymously), no al abrir el juego; supabase-js guarda la sesión
//     en localStorage, así que el navegador la recuerda;
//   * vincular email con updateUser({ email }) mantiene el mismo user_id;
//   * otro dispositivo: enlace mágico sin crear usuarios nuevos;
//   * borrar: delete_my_account y cerrar la sesión local, sin crear otra.
import type { User } from '@supabase/supabase-js';
import type { GameClient } from '../api/supabase';

export interface Player {
  id: string;
  /** Email confirmado, si lo hay. */
  email: string | null;
  /** Email pendiente de confirmar tras pedir vincularlo. */
  pendingEmail: string | null;
  isAnonymous: boolean;
}

export interface AuthApi {
  /** Devuelve el jugador de la sesión guardada, o null, sin crear ninguno. */
  restorePlayer(): Promise<Player | null>;
  /** Devuelve el jugador de la sesión guardada o crea uno anónimo. */
  ensurePlayer(): Promise<Player>;
  /** Envía el enlace para vincular un email a la cuenta actual (la crea si no hay). */
  linkEmail(email: string): Promise<Player>;
  /** Envía un enlace mágico para entrar con una cuenta ya vinculada. */
  signInWithEmail(email: string): Promise<void>;
  /** Borra la cuenta y sus datos y cierra la sesión, sin crear otra identidad. */
  deleteAccount(): Promise<void>;
  /** Avisa cuando cambia la sesión (por ejemplo, al volver de un enlace del email). */
  onPlayerChange(listener: (player: Player | null) => void): () => void;
}

export class AuthFailure extends Error {
  override name = 'AuthFailure';
}

export function toPlayer(user: User): Player {
  return {
    id: user.id,
    email: user.email === undefined || user.email === '' ? null : user.email,
    pendingEmail: user.new_email ?? null,
    isAnonymous: user.is_anonymous ?? false,
  };
}

/** Traduce los errores de Supabase Auth a mensajes para el jugador. */
/** Error de Supabase Auth (AuthError) o equivalente. */
export interface AuthErrorLike {
  code?: string;
  status?: number;
  message: string;
}

export function authErrorMessage(error: AuthErrorLike): string {
  if (
    error.status === 429 ||
    error.code === 'over_email_send_rate_limit' ||
    error.code === 'over_request_rate_limit'
  ) {
    return 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.';
  }
  if (
    error.code === 'otp_disabled' ||
    error.code === 'user_not_found' ||
    /signups not allowed/i.test(error.message)
  ) {
    return 'No hay ninguna cuenta con ese email. Vincúlalo primero desde el dispositivo donde juegas.';
  }
  if (error.code === 'email_exists') {
    return 'Ese email ya está vinculado a otra cuenta. Usa "Entrar con tu email".';
  }
  if (error.code === 'email_address_not_authorized') {
    // El SMTP por defecto de Supabase solo envía a los miembros del equipo.
    return 'Vincular el email aún no está disponible. Puedes seguir jugando sin cuenta.';
  }
  if (error.code === 'email_address_invalid' || error.code === 'validation_failed') {
    return 'Ese email no es válido.';
  }
  return 'No se ha podido completar. Inténtalo de nuevo.';
}

function fail(error: AuthErrorLike): never {
  throw new AuthFailure(authErrorMessage(error));
}

export function createAuthApi(client: GameClient, redirectTo: string): AuthApi {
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

  return {
    restorePlayer,
    ensurePlayer,

    async linkEmail(email) {
      await ensurePlayer();
      const { data, error } = await client.auth.updateUser(
        { email },
        { emailRedirectTo: redirectTo },
      );
      if (error !== null) {
        fail(error);
      }
      return toPlayer(data.user);
    },

    async signInWithEmail(email) {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
      });
      if (error !== null) {
        fail(error);
      }
    },

    async deleteAccount() {
      const { error } = await client.rpc('delete_my_account');
      if (error !== null) {
        throw new AuthFailure('No se han podido borrar tus datos. Inténtalo de nuevo.');
      }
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
