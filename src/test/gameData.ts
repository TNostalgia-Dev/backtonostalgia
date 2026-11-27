// Datos de ejemplo para los tests del juego.
import type { AttemptState, FinishResult, Reveal, Today } from '../game/types';

export function reveal(overrides: Partial<Reveal> = {}): Reveal {
  return {
    points: 2,
    answers: [{ label: 'Kiwi', tier: 'ayer', points: 2 }],
    reliquia: 'Azufaifa',
    found_reliquia: false,
    ...overrides,
  };
}

export function attempt(overrides: Partial<AttemptState> = {}): AttemptState {
  return {
    attempt_id: 11,
    position: 1,
    prompt: 'Frutas',
    status: 'reading',
    reading_ends_at: '2030-03-12T09:00:03Z',
    ends_at: '2030-03-12T09:01:03Z',
    accepted: [],
    reveal: null,
    ...overrides,
  };
}

export function today(overrides: Partial<Today> = {}): Today {
  return {
    server_now: '2030-03-12T09:00:00Z',
    challenge_date: '2030-03-12',
    number: 12,
    available: true,
    next_challenge_at: '2030-03-13T08:00:00Z',
    play_deadline: '2030-03-13T08:15:00Z',
    play: null,
    questions: [
      { position: 1, status: 'pending' },
      { position: 2, status: 'pending' },
      { position: 3, status: 'pending' },
    ],
    ...overrides,
  };
}

export function finishResult(overrides: Partial<FinishResult> = {}): FinishResult {
  return {
    attempt_id: 11,
    position: 1,
    reveal: reveal(),
    play: { completed_at: null, total_points: null },
    ...overrides,
  };
}
