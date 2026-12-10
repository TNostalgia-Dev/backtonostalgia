import { describe, expect, it } from 'vitest';
import { MIN_YEAR } from '../domain/yearTravel';
import {
  bestTier,
  closedFromToday,
  closedQuestion,
  gameReducer,
  hudProgress,
  initialView,
  viewFromToday,
  type GameView,
} from './machine';
import { attempt, finishResult, reveal, today } from '../test/gameData';

const question = (accepted: string[] = []): GameView => ({
  phase: 'question',
  question: {
    attemptId: 11,
    position: 1,
    prompt: 'Frutas',
    readingEndsAt: Date.parse('2030-03-12T09:00:03Z'),
    endsAt: Date.parse('2030-03-12T09:01:03Z'),
    accepted,
    closing: false,
  },
});

describe('viewFromToday', () => {
  it('sin contenido, el reto no está disponible', () => {
    expect(viewFromToday(today({ available: false, questions: [] }))).toEqual({
      phase: 'unavailable',
      nextChallengeAt: Date.parse('2030-03-13T08:00:00Z'),
    });
  });

  it('sin partida, está listo para empezar', () => {
    expect(viewFromToday(today())).toEqual({ phase: 'ready', number: 12 });
  });

  it('con la partida terminada, muestra que ya ha jugado', () => {
    const view = viewFromToday(
      today({
        play: {
          started_at: '2030-03-12T09:00:00Z',
          completed_at: '2030-03-12T09:05:00Z',
          total_points: 45,
        },
      }),
    );
    expect(view).toEqual({ phase: 'done', totalPoints: 45 });
  });

  it('reanuda una pregunta abierta con sus respuestas', () => {
    const view = viewFromToday(
      today({
        questions: [
          attempt({ status: 'open', accepted: ['Kiwi'] }),
          { position: 2, status: 'pending' },
        ],
      }),
    );
    expect(view).toMatchObject({
      phase: 'question',
      question: { attemptId: 11, accepted: ['Kiwi'], closing: false },
    });
  });

  it('reanuda también durante la lectura', () => {
    expect(viewFromToday(today({ questions: [attempt({ status: 'reading' })] })).phase).toBe(
      'question',
    );
  });

  it('al volver con la pregunta caducada, muestra su revelado', () => {
    const view = viewFromToday(
      today({
        questions: [
          attempt({ status: 'closed', reveal: reveal() }),
          { position: 2, status: 'pending' },
        ],
      }),
    );
    expect(view).toEqual({
      phase: 'reveal',
      revealed: { position: 1, prompt: 'Frutas', reveal: reveal() },
      isLast: false,
      totalPoints: null,
      resumed: true,
    });
  });
});

describe('gameReducer', () => {
  it('empieza cargando', () => {
    expect(initialView).toEqual({ phase: 'loading' });
  });

  it('loaded → pantalla según el día', () => {
    expect(gameReducer(initialView, { type: 'loaded', today: today() })).toEqual({
      phase: 'ready',
      number: 12,
    });
  });

  it('inicio → lectura/respuesta', () => {
    const starting = gameReducer({ phase: 'ready', number: 12 }, { type: 'starting', position: 1 });
    expect(starting).toEqual({ phase: 'starting', position: 1 });
    const started = gameReducer(starting, {
      type: 'started',
      attempt: attempt({ status: 'reading' }),
    });
    expect(started).toMatchObject({
      phase: 'question',
      question: {
        position: 1,
        prompt: 'Frutas',
        readingEndsAt: Date.parse('2030-03-12T09:00:03Z'),
      },
    });
  });

  it('añade las respuestas aceptadas sin repetirlas', () => {
    let view = gameReducer(question(), { type: 'accepted', label: 'Kiwi' });
    view = gameReducer(view, { type: 'accepted', label: 'Kiwi' });
    view = gameReducer(view, { type: 'accepted', label: 'Mango' });
    expect(view).toMatchObject({ question: { accepted: ['Kiwi', 'Mango'] } });
  });

  it('ignora respuestas fuera de una pregunta', () => {
    const ready: GameView = { phase: 'ready', number: 1 };
    expect(gameReducer(ready, { type: 'accepted', label: 'Kiwi' })).toBe(ready);
    expect(gameReducer(ready, { type: 'closing' })).toBe(ready);
  });

  it('closing bloquea la pregunta hasta el revelado', () => {
    expect(gameReducer(question(), { type: 'closing' })).toMatchObject({
      question: { closing: true },
    });
  });

  it('finished → revelado de la pregunta', () => {
    expect(gameReducer(question(['Kiwi']), { type: 'finished', result: finishResult() })).toEqual({
      phase: 'reveal',
      revealed: { position: 1, prompt: 'Frutas', reveal: reveal() },
      isLast: false,
      totalPoints: null,
      resumed: false,
    });
  });

  it('ignora el cierre de otro intento', () => {
    const view = question();
    expect(gameReducer(view, { type: 'finished', result: finishResult({ attempt_id: 99 }) })).toBe(
      view,
    );
  });

  it('el revelado de la tercera pregunta lleva al viaje con el total', () => {
    const third: GameView = {
      phase: 'question',
      question: {
        attemptId: 13,
        position: 3,
        prompt: 'P3',
        readingEndsAt: 0,
        endsAt: 0,
        accepted: [],
        closing: true,
      },
    };
    const revealed = gameReducer(third, {
      type: 'finished',
      result: finishResult({
        attempt_id: 13,
        position: 3,
        play: { completed_at: '2030-03-12T09:05:00Z', total_points: 45 },
      }),
    });
    expect(revealed).toMatchObject({ phase: 'reveal', isLast: true, totalPoints: 45 });
    expect(gameReducer(revealed, { type: 'travel' })).toEqual({ phase: 'travel', totalPoints: 45 });
  });

  it('no viaja antes de la tercera pregunta', () => {
    const revealed = gameReducer(question(), { type: 'finished', result: finishResult() });
    expect(gameReducer(revealed, { type: 'travel' })).toBe(revealed);
  });

  it('viaja con 0 puntos si el total no ha llegado (reanudación)', () => {
    const view: GameView = {
      phase: 'reveal',
      revealed: { position: 3, prompt: 'P3', reveal: reveal() },
      isLast: true,
      totalPoints: null,
      resumed: true,
    };
    expect(gameReducer(view, { type: 'travel' })).toEqual({ phase: 'travel', totalPoints: 0 });
  });

  it('un fallo muestra el error y retry vuelve a cargar', () => {
    const failed = gameReducer(question(), { type: 'failed', message: 'Sin conexión' });
    expect(failed).toEqual({ phase: 'error', message: 'Sin conexión' });
    expect(gameReducer(failed, { type: 'retry' })).toEqual({ phase: 'loading' });
  });
});

describe('historial de preguntas cerradas', () => {
  it('bestTier elige la rareza con más puntos, o null sin aciertos', () => {
    expect(
      bestTier(
        reveal({
          answers: [
            { label: 'Kiwi', tier: 'ayer', points: 2 },
            { label: 'Pomelo', tier: 'vintage', points: 5 },
            { label: 'Pera', tier: 'siempre', points: 1 },
          ],
        }),
      ),
    ).toBe('vintage');
    expect(bestTier(reveal({ answers: [], points: 0 }))).toBeNull();
  });

  it('al empezar el día no hay preguntas cerradas', () => {
    expect(closedFromToday(today())).toEqual([]);
  });

  it('al reanudar, recoge las preguntas cerradas en orden', () => {
    const closed = closedFromToday(
      today({
        questions: [
          attempt({ position: 1, status: 'closed', reveal: reveal({ points: 14 }) }),
          attempt({ attempt_id: 12, position: 2, status: 'open' }),
          { position: 3, status: 'pending' },
        ],
      }),
    );
    expect(closed).toEqual([{ position: 1, points: 14, bestTier: 'ayer' }]);
  });

  it('tras finished, la pregunta revelada se añade con closedQuestion', () => {
    const result = finishResult({ reveal: reveal({ points: 9 }) });
    expect(closedQuestion(result.position, result.reveal)).toEqual({
      position: 1,
      points: 9,
      bestTier: 'ayer',
    });
  });
});

describe('hudProgress', () => {
  const q = (position: number, points: number) => ({ position, points, bestTier: null });

  it('sin preguntas cerradas, el año del reto', () => {
    expect(hudProgress(2026, [], null)).toEqual({ year: 2026, points: 0 });
  });

  it('en una pregunta, descuenta todas las cerradas', () => {
    expect(hudProgress(2026, [q(1, 14)], null)).toEqual({ year: 2012, points: 14 });
  });

  it('en el revelado, la pregunta revelada aún no cuenta', () => {
    expect(hudProgress(2026, [q(1, 14), q(2, 9)], 2)).toEqual({ year: 2012, points: 14 });
  });

  it('no baja del año mínimo del viaje', () => {
    expect(hudProgress(2026, [q(1, 150), q(2, 150)], null)).toEqual({
      year: MIN_YEAR,
      points: 300,
    });
  });
});
