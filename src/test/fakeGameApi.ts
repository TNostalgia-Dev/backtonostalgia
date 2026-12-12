// GameApi en memoria que imita las reglas del servidor con la hora de Date.now()
// (usar con vi.useFakeTimers / vi.setSystemTime).
import { vi } from 'vitest';
import { normalize } from '../domain/normalize';
import { checkName } from '../domain/username';
import { fakeGroups, type FakeGroupSeed } from './fakeGroups';
import type { Tier } from '../domain/tiers';
import type {
  AttemptState,
  DayResults,
  GameApi,
  QuestionState,
  Ranking,
  Reveal,
  Today,
} from '../game/types';

const READING_MS = 3000;
const ANSWER_MS = 60_000;
const TOLERANCE_MS = 2000;
const POINTS: Record<Tier, number> = { siempre: 1, ayer: 2, retro: 3, vintage: 5, reliquia: 10 };

export const QUESTIONS: { prompt: string; answers: Record<string, Tier> }[] = [
  {
    prompt: 'Frutas',
    answers: {
      Manzana: 'siempre',
      Kiwi: 'ayer',
      Higo: 'retro',
      Caqui: 'vintage',
      Azufaifa: 'reliquia',
    },
  },
  {
    prompt: 'Colores',
    answers: {
      Rojo: 'siempre',
      Gris: 'ayer',
      Lila: 'retro',
      Ocre: 'vintage',
      Bermellón: 'reliquia',
    },
  },
  {
    prompt: 'Profesiones',
    answers: {
      Médico: 'siempre',
      Fontanero: 'ayer',
      Piloto: 'retro',
      Juez: 'vintage',
      Afilador: 'reliquia',
    },
  },
];

interface Attempt {
  id: number;
  position: number;
  readingEndsAt: number;
  endsAt: number;
  closedAt: number | null;
  accepted: string[];
}

export interface FakeGameOptions {
  available?: boolean;
  number?: number;
  /** Nombre en el ranking con el que empieza el jugador. */
  username?: string | null;
  /** Nombres que ya tienen otros jugadores (set_username responde taken). */
  takenNames?: string[];
  /** Grupos que ya existen, con o sin el jugador entre sus miembros. */
  groups?: FakeGroupSeed[];
  /** El jugador ya ha terminado el reto de hoy (para ver respuestas en un grupo). */
  finishedToday?: boolean;
}

export function fakeGameApi(options: FakeGameOptions = {}) {
  const attempts: Attempt[] = [];
  let completedAt: number | null = null;
  let username = options.username ?? null;
  const taken = new Set((options.takenNames ?? []).map(normalize));

  const iso = (ms: number) => new Date(ms).toISOString();

  const groupState = fakeGroups(options.groups ?? [], {
    finished: () => {
      closeExpired();
      return options.finishedToday === true || completedAt !== null;
    },
    points: () => (completedAt === null ? null : total()),
  });
  const question = (position: number) => QUESTIONS[position - 1]!;
  const tierOf = (position: number, label: string) => question(position).answers[label]!;

  function reveal(attempt: Attempt): Reveal {
    const answers = attempt.accepted.map((label) => {
      const tier = tierOf(attempt.position, label);
      return { label, tier, points: POINTS[tier] };
    });
    const reliquia = Object.entries(question(attempt.position).answers).find(
      ([, tier]) => tier === 'reliquia',
    )![0];
    return {
      points: answers.reduce((sum, a) => sum + a.points, 0),
      answers,
      reliquia,
      found_reliquia: attempt.accepted.includes(reliquia),
    };
  }

  function total() {
    return attempts.reduce((sum, a) => sum + reveal(a).points, 0);
  }

  function close(attempt: Attempt, at: number) {
    attempt.closedAt ??= at;
    if (attempts.length === 3 && attempts.every((a) => a.closedAt !== null)) {
      completedAt ??= at;
    }
  }

  function closeExpired() {
    const now = Date.now();
    for (const attempt of attempts) {
      if (attempt.closedAt === null && now > attempt.endsAt + TOLERANCE_MS)
        close(attempt, attempt.endsAt);
    }
  }

  function state(attempt: Attempt): AttemptState {
    const now = Date.now();
    return {
      attempt_id: attempt.id,
      position: attempt.position,
      prompt: question(attempt.position).prompt,
      status:
        attempt.closedAt !== null ? 'closed' : now < attempt.readingEndsAt ? 'reading' : 'open',
      reading_ends_at: iso(attempt.readingEndsAt),
      ends_at: iso(attempt.endsAt),
      accepted: [...attempt.accepted],
      reveal: attempt.closedAt === null ? null : reveal(attempt),
    };
  }

  function find(attemptId: number) {
    const attempt = attempts.find((a) => a.id === attemptId);
    if (attempt === undefined) throw new Error('attempt_not_found');
    return attempt;
  }

  const api = {
    getToday: vi.fn<GameApi['getToday']>(() => {
      closeExpired();
      const questions: QuestionState[] = [1, 2, 3].map((position) => {
        const attempt = attempts.find((a) => a.position === position);
        return attempt === undefined ? { position, status: 'pending' } : state(attempt);
      });
      const today: Today = {
        server_now: iso(Date.now()),
        challenge_date: '2030-03-12',
        number: options.number ?? 12,
        available: options.available ?? true,
        next_challenge_at: '2030-03-13T08:00:00.000Z',
        play_deadline: '2030-03-13T08:15:00.000Z',
        play:
          attempts.length === 0
            ? null
            : {
                started_at: iso(attempts[0]!.readingEndsAt - READING_MS),
                completed_at: completedAt === null ? null : iso(completedAt),
                total_points: completedAt === null ? null : total(),
              },
        questions: options.available === false ? [] : questions,
      };
      return Promise.resolve(today);
    }),

    startQuestion: vi.fn<GameApi['startQuestion']>((position) => {
      closeExpired();
      const existing = attempts.find((a) => a.position === position);
      if (existing !== undefined)
        return Promise.resolve({ ...state(existing), server_now: iso(Date.now()) });
      const now = Date.now();
      const attempt: Attempt = {
        id: 100 + position,
        position,
        readingEndsAt: now + READING_MS,
        endsAt: now + READING_MS + ANSWER_MS,
        closedAt: null,
        accepted: [],
      };
      attempts.push(attempt);
      return Promise.resolve({ ...state(attempt), server_now: iso(now) });
    }),

    submitAnswer: vi.fn<GameApi['submitAnswer']>((attemptId, text) => {
      const attempt = find(attemptId);
      const now = Date.now();
      if (attempt.closedAt !== null) return Promise.resolve({ status: 'closed' });
      if (now > attempt.endsAt + TOLERANCE_MS) {
        close(attempt, attempt.endsAt);
        return Promise.resolve({ status: 'closed' });
      }
      if (now < attempt.readingEndsAt) return Promise.resolve({ status: 'reading' });
      const label = Object.keys(question(attempt.position).answers).find(
        (l) => normalize(l) === normalize(text),
      );
      if (label === undefined) return Promise.resolve({ status: 'invalid' });
      if (attempt.accepted.includes(label)) return Promise.resolve({ status: 'duplicate', label });
      attempt.accepted.push(label);
      return Promise.resolve({
        status: 'accepted',
        label,
        accepted_count: attempt.accepted.length,
      });
    }),

    suggestAnswer: vi.fn<GameApi['suggestAnswer']>((attemptId, text) => {
      const attempt = find(attemptId);
      const match = Object.keys(question(attempt.position).answers).find(
        (l) =>
          !attempt.accepted.includes(l) &&
          normalize(l).startsWith(normalize(text).slice(0, 3)) &&
          normalize(l) !== normalize(text),
      );
      return Promise.resolve(match ?? null);
    }),

    finishQuestion: vi.fn<GameApi['finishQuestion']>((attemptId) => {
      const attempt = find(attemptId);
      close(attempt, Math.min(Date.now(), attempt.endsAt));
      return Promise.resolve({
        attempt_id: attempt.id,
        position: attempt.position,
        reveal: reveal(attempt),
        play: {
          completed_at: completedAt === null ? null : iso(completedAt),
          total_points: completedAt === null ? null : total(),
        },
      });
    }),

    getDayResults: vi.fn<GameApi['getDayResults']>(() => {
      closeExpired();
      if (attempts.length === 0) return Promise.resolve(null);
      const results: DayResults = {
        challenge_date: '2030-03-12',
        number: options.number ?? 12,
        provisional: true,
        completed_at: completedAt === null ? null : iso(completedAt),
        total_points: completedAt === null ? null : total(),
        fact: null,
        questions: attempts
          .filter((a) => a.closedAt !== null)
          .map((a) => {
            const r = reveal(a);
            return {
              position: a.position,
              prompt: question(a.position).prompt,
              points: r.points,
              reliquia: r.reliquia,
              // Un solo jugador: el 100 % dio cada una de sus respuestas.
              answers: r.answers.map((answer) => ({ ...answer, percent: 100 })),
            };
          }),
      };
      return Promise.resolve(results);
    }),

    getMyStats: vi.fn<GameApi['getMyStats']>(() =>
      Promise.resolve({
        days_played: completedAt === null ? 0 : 1,
        average_points: completedAt === null ? null : total(),
        best_points: completedAt === null ? null : total(),
        best_date: completedAt === null ? null : '2030-03-12',
        furthest_year: completedAt === null ? null : 2030 - total(),
        current_streak: completedAt === null ? 0 : 1,
        best_streak: completedAt === null ? 0 : 1,
        found_by_tier: { siempre: 0, ayer: 0, retro: 0, vintage: 0, reliquia: 0 },
      }),
    ),

    getImageCredits: vi.fn<GameApi['getImageCredits']>(() => Promise.resolve([])),

    getMyProfile: vi.fn<GameApi['getMyProfile']>(() => Promise.resolve({ username })),

    // Como set_username, sin reservados ni límite de frecuencia.
    setUsername: vi.fn<GameApi['setUsername']>((text) => {
      const check = checkName(text);
      if (check.status !== 'ok') return Promise.resolve({ status: check.status });
      if (taken.has(normalize(check.name))) return Promise.resolve({ status: 'taken' });
      username = check.name;
      return Promise.resolve({ status: 'ok', username });
    }),

    clearUsername: vi.fn<GameApi['clearUsername']>(() => {
      username = null;
      return Promise.resolve({ status: 'ok' });
    }),

    // Un único jugador: aparece si tiene nombre y ha terminado el reto.
    getRanking: vi.fn<GameApi['getRanking']>((period) => {
      closeExpired();
      const me =
        username !== null && completedAt !== null
          ? { position: 1, name: username, points: total() }
          : null;
      const ranking: Ranking = {
        period,
        from: period === 'all' ? null : '2030-03-12',
        to: '2030-03-12',
        total: me === null ? 0 : 1,
        has_name: username !== null,
        rows: me === null ? [] : [{ ...me, me: true }],
        me,
      };
      return Promise.resolve(ranking);
    }),

    ...groupState.api,

    factImageUrl: vi.fn<GameApi['factImageUrl']>(
      (path) => `https://supabase.test/storage/v1/object/public/year-facts/${path}`,
    ),
  } satisfies GameApi;

  // groupState: el estado de los grupos y codeOf(nombre) para los tests.
  return Object.assign(api, { groupState });
}

export type FakeGameApi = ReturnType<typeof fakeGameApi>;
