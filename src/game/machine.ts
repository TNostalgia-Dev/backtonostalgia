// Estado de la partida (design.md, decisión 10): un reducer alimentado por las
// respuestas de las RPC. No sabe la hora: la lectura y el tiempo restante los
// calcula la vista con el reloj del servidor (clock.ts).
//
//   loading ─► ready ─(start)─► question ─(finish)─► reveal ─(start)─► question …
//                                                       └─(3.ª pregunta)─► travel
//   loading ─► unavailable (sin reto) · done (ya jugado) · question (reanudar)
//            · reveal (volver con la pregunta caducada)
import type { AttemptState, FinishResult, Reveal, Today } from './types';

export const QUESTIONS_PER_DAY = 3;

export interface ActiveQuestion {
  attemptId: number;
  position: number;
  prompt: string;
  /** Hora del servidor (ms) en que acaba la lectura y empieza la respuesta. */
  readingEndsAt: number;
  /** Hora del servidor (ms) en que acaba el periodo de respuesta. */
  endsAt: number;
  accepted: string[];
  /** Se está cerrando ("Terminar" o fin del tiempo): el campo se bloquea. */
  closing: boolean;
}

export interface RevealedQuestion {
  position: number;
  prompt: string;
  reveal: Reveal;
}

export type GameView =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'unavailable'; nextChallengeAt: number }
  | { phase: 'ready'; number: number | null }
  | { phase: 'starting'; position: number }
  | { phase: 'question'; question: ActiveQuestion }
  | { phase: 'reveal'; revealed: RevealedQuestion; isLast: boolean; totalPoints: number | null }
  | { phase: 'travel'; totalPoints: number }
  | { phase: 'done'; totalPoints: number | null };

export type GameEvent =
  | { type: 'loaded'; today: Today }
  | { type: 'starting'; position: number }
  | { type: 'started'; attempt: AttemptState }
  | { type: 'accepted'; label: string }
  | { type: 'closing' }
  | { type: 'finished'; result: FinishResult }
  | { type: 'travel' }
  | { type: 'failed'; message: string }
  | { type: 'retry' };

export const initialView: GameView = { phase: 'loading' };

function toActive(attempt: AttemptState): ActiveQuestion {
  return {
    attemptId: attempt.attempt_id,
    position: attempt.position,
    prompt: attempt.prompt,
    readingEndsAt: Date.parse(attempt.reading_ends_at),
    endsAt: Date.parse(attempt.ends_at),
    accepted: attempt.accepted,
    closing: false,
  };
}

/** Pantalla en la que hay que retomar el día según get_today. */
export function viewFromToday(today: Today): GameView {
  if (!today.available) {
    return { phase: 'unavailable', nextChallengeAt: Date.parse(today.next_challenge_at) };
  }
  if (today.play?.completed_at) {
    return { phase: 'done', totalPoints: today.play.total_points };
  }

  const attempts = today.questions.filter((q): q is AttemptState => q.status !== 'pending');
  const open = attempts.find((q) => q.status !== 'closed');
  if (open !== undefined) {
    return { phase: 'question', question: toActive(open) };
  }

  const lastClosed = attempts.at(-1);
  if (lastClosed?.reveal) {
    return {
      phase: 'reveal',
      revealed: {
        position: lastClosed.position,
        prompt: lastClosed.prompt,
        reveal: lastClosed.reveal,
      },
      isLast: lastClosed.position === QUESTIONS_PER_DAY,
      totalPoints: null,
    };
  }
  return { phase: 'ready', number: today.number };
}

export function gameReducer(view: GameView, event: GameEvent): GameView {
  switch (event.type) {
    case 'loaded':
      return viewFromToday(event.today);

    case 'starting':
      return { phase: 'starting', position: event.position };

    case 'started':
      return { phase: 'question', question: toActive(event.attempt) };

    case 'accepted':
      if (view.phase !== 'question' || view.question.accepted.includes(event.label)) {
        return view;
      }
      return {
        ...view,
        question: { ...view.question, accepted: [...view.question.accepted, event.label] },
      };

    case 'closing':
      return view.phase === 'question'
        ? { ...view, question: { ...view.question, closing: true } }
        : view;

    case 'finished': {
      if (view.phase !== 'question' || view.question.attemptId !== event.result.attempt_id) {
        return view;
      }
      return {
        phase: 'reveal',
        revealed: {
          position: view.question.position,
          prompt: view.question.prompt,
          reveal: event.result.reveal,
        },
        isLast: view.question.position === QUESTIONS_PER_DAY,
        totalPoints: event.result.play.total_points,
      };
    }

    case 'travel':
      if (view.phase !== 'reveal' || !view.isLast) {
        return view;
      }
      return { phase: 'travel', totalPoints: view.totalPoints ?? 0 };

    case 'failed':
      return { phase: 'error', message: event.message };

    case 'retry':
      return { phase: 'loading' };
  }
}
