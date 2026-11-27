// Respuestas de las funciones RPC del juego (supabase/migrations/*_game_play.sql).
// Las horas llegan como texto ISO del servidor.
import type { Tier } from '../domain/tiers';

export interface RevealedAnswer {
  label: string;
  tier: Tier;
  points: number;
}

export interface Reveal {
  points: number;
  answers: RevealedAnswer[];
  reliquia: string;
  found_reliquia: boolean;
}

export interface PendingQuestion {
  position: number;
  status: 'pending';
}

export interface AttemptState {
  attempt_id: number;
  position: number;
  prompt: string;
  status: 'reading' | 'open' | 'closed';
  reading_ends_at: string;
  ends_at: string;
  /** Respuestas aceptadas, sin rareza. */
  accepted: string[];
  /** Solo con la pregunta cerrada. */
  reveal: Reveal | null;
}

export type QuestionState = PendingQuestion | AttemptState;

export interface PlaySummary {
  started_at: string;
  completed_at: string | null;
  total_points: number | null;
}

export interface Today {
  server_now: string;
  challenge_date: string;
  number: number | null;
  available: boolean;
  next_challenge_at: string;
  play_deadline: string;
  play: PlaySummary | null;
  questions: QuestionState[];
}

export type StartResult = AttemptState & { server_now: string };

export type SubmitResult =
  | { status: 'accepted'; label: string; accepted_count: number }
  | { status: 'duplicate'; label: string }
  | { status: 'invalid' | 'reading' | 'closed' };

export interface FinishResult {
  attempt_id: number;
  position: number;
  reveal: Reveal;
  play: { completed_at: string | null; total_points: number | null };
}

export interface ResultAnswer extends RevealedAnswer {
  /** % de jugadores que cerraron la pregunta y dieron esta respuesta. */
  percent: number;
}

export interface ResultQuestion {
  position: number;
  prompt: string;
  points: number;
  reliquia: string;
  answers: ResultAnswer[];
}

/** get_day_results: resumen de un día jugado (null si no lo jugó). */
export interface DayResults {
  challenge_date: string;
  number: number | null;
  /** Los porcentajes cambian mientras el día siga abierto. */
  provisional: boolean;
  completed_at: string | null;
  total_points: number | null;
  questions: ResultQuestion[];
}

/** get_my_stats: estadísticas de las partidas terminadas. */
export interface MyStats {
  days_played: number;
  average_points: number | null;
  best_points: number | null;
  best_date: string | null;
  /** Año más lejano sin aplicar el año mínimo (lo aplica el cliente). */
  furthest_year: number | null;
  current_streak: number;
  best_streak: number;
  found_by_tier: Record<Tier, number>;
}

export interface GameApi {
  getToday(): Promise<Today>;
  startQuestion(position: number): Promise<StartResult>;
  submitAnswer(attemptId: number, text: string): Promise<SubmitResult>;
  /** Como mucho una sugerencia; se cancela con signal. */
  suggestAnswer(attemptId: number, text: string, signal: AbortSignal): Promise<string | null>;
  finishQuestion(attemptId: number): Promise<FinishResult>;
  /** Sin fecha, el día de juego actual. */
  getDayResults(date?: string): Promise<DayResults | null>;
  getMyStats(): Promise<MyStats>;
}
