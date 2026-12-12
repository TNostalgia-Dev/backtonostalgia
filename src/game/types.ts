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
  /** En el ranking de un grupo, el id de la pertenencia (member_id). */
  id?: number;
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

/** get_my_groups: los grupos del jugador, por orden de entrada. */
export interface GroupSummary {
  id: number;
  name: string;
  members: number;
  /** Su nombre en ese grupo. */
  nickname: string;
  is_admin: boolean;
}

/** Fallos del nombre dentro de un grupo (mismas reglas que el del ranking). */
export type NicknameFailure = 'invalid_length' | 'invalid_chars' | 'reserved';

export type CreateGroupResult =
  | { status: 'ok'; group_id: number; code: string }
  | { status: 'invalid_group_name' | 'group_limit' | NicknameFailure };

/** Por qué no se puede entrar en un grupo con un código. */
export type JoinFailure = 'not_found' | 'banned' | 'full' | 'group_limit' | 'too_many';

/** find_group: antes de unirse solo se conoce el nombre del grupo. */
export type FindGroupResult =
  { status: 'ok'; name: string } | { status: 'member'; group_id: number } | { status: JoinFailure };

export type JoinGroupResult =
  | { status: 'ok' | 'member'; group_id: number }
  | { status: JoinFailure | NicknameFailure | 'taken' };

/** Un miembro se identifica por su pertenencia, nunca por su cuenta. */
export interface GroupMember {
  member_id: number;
  nickname: string;
  is_admin: boolean;
}

/** get_group: solo para sus miembros. */
export interface Group {
  id: number;
  name: string;
  /** 6 letras, sin guion. */
  code: string;
  me: GroupMember;
  members: GroupMember[];
}

export interface MemberAnswer {
  label: string;
  tier: Tier;
  points: number;
}

export interface MemberQuestion {
  position: number;
  prompt: string;
  /** Puntos de la pregunta. */
  points: number;
  /** En el orden en que las dio. */
  answers: MemberAnswer[];
}

/** get_member_answers: locked si quien pregunta no ha terminado hoy. */
export type MemberAnswers =
  { status: 'ok'; questions: MemberQuestion[] } | { status: 'locked' | 'not_played' };

export type SetGroupNicknameResult =
  { status: 'ok'; nickname: string } | { status: NicknameFailure | 'taken' };

export type RenameGroupResult =
  { status: 'ok'; name: string } | { status: 'invalid_group_name' | 'forbidden' };

export interface ExpelMemberResult {
  status: 'ok' | 'forbidden';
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
  getMyGroups(): Promise<GroupSummary[]>;
  createGroup(name: string, nickname: string): Promise<CreateGroupResult>;
  findGroup(code: string): Promise<FindGroupResult>;
  joinGroup(code: string, nickname: string): Promise<JoinGroupResult>;
  /** Falla con el código not_a_member si el jugador no es miembro. */
  getGroup(groupId: number): Promise<Group>;
  getGroupRanking(groupId: number, period: RankingPeriod): Promise<Ranking>;
  getMemberAnswers(groupId: number, memberId: number): Promise<MemberAnswers>;
  setGroupNickname(groupId: number, nickname: string): Promise<SetGroupNicknameResult>;
  renameGroup(groupId: number, name: string): Promise<RenameGroupResult>;
  leaveGroup(groupId: number): Promise<void>;
  expelMember(groupId: number, memberId: number): Promise<ExpelMemberResult>;
  /** URL pública de la imagen de un hecho, sin ninguna petición. */
  factImageUrl(path: string): string;
}
