// Respuestas de las funciones RPC del juego (supabase/migrations/*_game_play.sql).
// Las horas llegan como texto ISO del servidor.
import type { Tier } from '../domain/tiers';
import type { NameStatus } from '../domain/username';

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

export const FACT_CATEGORIES = [
  'ciencia',
  'tecnologia',
  'arte',
  'musica',
  'cine',
  'deporte',
  'vida',
] as const;

export type FactCategory = (typeof FACT_CATEGORIES)[number];

/** Imagen ya publicada de un hecho; la URL sale de GameApi.factImageUrl(path). */
export interface FactImage {
  path: string;
  width: number;
  height: number;
  alt: string;
}

/** Hecho del año de destino, fijo para la partida (spec time-travel-results). */
export interface YearFact {
  id: string;
  year: number;
  text: string;
  category: FactCategory;
  more_info: string;
  /** null: se muestra la ilustración de la categoría. */
  image: FactImage | null;
}

/** Crédito de una imagen publicada (credits/<década>.json, de content_image_credits). */
export interface ImageCredit {
  year: number;
  text: string;
  author: string | null;
  license: string;
  license_url: string | null;
  page_url: string;
}

/** get_day_results: resumen de un día jugado (null si no lo jugó). */
export interface DayResults {
  challenge_date: string;
  number: number | null;
  /** Los porcentajes cambian mientras el día siga abierto. */
  provisional: boolean;
  completed_at: string | null;
  total_points: number | null;
  /** null si la partida no está completada o su año no tiene hechos. */
  fact: YearFact | null;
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

/** Periodos del ranking (spec leaderboard): hoy, semana, mes e histórico. */
export type RankingPeriod = 'day' | 'week' | 'month' | 'all';

export interface RankingRow {
  /** Los empates comparten posición (1, 1, 3). */
  position: number;
  name: string;
  points: number;
  /** La fila es la del propio jugador. */
  me: boolean;
}

/** get_ranking: como mucho 100 filas, y la posición propia aunque quede fuera. */
export interface Ranking {
  period: RankingPeriod;
  /** null en el histórico. */
  from: string | null;
  to: string;
  /** Jugadores clasificados en el periodo. */
  total: number;
  /** El jugador tiene nombre en el ranking. */
  has_name: boolean;
  rows: RankingRow[];
  /** null si el jugador no tiene nombre o no ha terminado ningún reto en el periodo. */
  me: Omit<RankingRow, 'me'> | null;
}

/** get_my_profile: nombre en el ranking, null si no tiene. */
export interface MyProfile {
  username: string | null;
}

export type SetUsernameResult =
  { status: 'ok'; username: string } | { status: Exclude<NameStatus, 'ok'> };

export interface ClearUsernameResult {
  status: 'ok' | 'too_many';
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
  /** Créditos de las imágenes de una década (1980 → 1980-1989). */
  getImageCredits(decade: number): Promise<ImageCredit[]>;
  getMyProfile(): Promise<MyProfile>;
  setUsername(username: string): Promise<SetUsernameResult>;
  clearUsername(): Promise<ClearUsernameResult>;
  getRanking(period: RankingPeriod): Promise<Ranking>;
  /** URL pública de la imagen de un hecho, sin ninguna petición. */
  factImageUrl(path: string): string;
}
