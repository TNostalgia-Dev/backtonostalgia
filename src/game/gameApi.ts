import type { GameClient } from '../api/supabase';
import type {
  DayResults,
  FinishResult,
  GameApi,
  MyStats,
  StartResult,
  SubmitResult,
  Today,
} from './types';

export class GameFailure extends Error {
  override name = 'GameFailure';
}

const MESSAGES: Record<string, string> = {
  play_completed: 'Ya has jugado el reto de hoy.',
  question_in_progress: 'Ya tienes una pregunta en marcha.',
  question_out_of_order: 'Las preguntas se juegan en orden.',
  question_not_found: 'Esta pregunta no existe.',
  attempt_not_found: 'No se ha encontrado tu partida.',
  not_authenticated: 'Tu sesión ha caducado. Recarga la página.',
};

/** Mensaje para el jugador a partir del error de una RPC. */
export function gameErrorMessage(error: { message: string }): string {
  return MESSAGES[error.message] ?? 'No se ha podido conectar con el juego. Inténtalo de nuevo.';
}

async function call<T>(
  request: PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T> {
  const { data, error } = await request;
  if (error !== null) {
    throw new GameFailure(gameErrorMessage(error));
  }
  return data as T;
}

export function createGameApi(client: GameClient): GameApi {
  return {
    getToday: () => call<Today>(client.rpc('get_today')),
    startQuestion: (position) =>
      call<StartResult>(client.rpc('start_question', { p_position: position })),
    submitAnswer: (attemptId, text) =>
      call<SubmitResult>(client.rpc('submit_answer', { p_attempt_id: attemptId, p_text: text })),
    async suggestAnswer(attemptId, text, signal) {
      const { data, error } = await client
        .rpc('suggest_answer', { p_attempt_id: attemptId, p_text: text })
        .abortSignal(signal);
      // Una sugerencia que falla o se cancela simplemente no se muestra.
      return error === null ? data : null;
    },
    finishQuestion: (attemptId) =>
      call<FinishResult>(client.rpc('finish_question', { p_attempt_id: attemptId })),
    getDayResults: (date) =>
      call<DayResults | null>(
        client.rpc('get_day_results', date === undefined ? {} : { p_date: date }),
      ),
    getMyStats: () => call<MyStats>(client.rpc('get_my_stats')),
  };
}
