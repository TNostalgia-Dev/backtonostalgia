import { describe, expect, it } from 'vitest';
import { gameReducer, initialView, viewFromToday, type GameView } from './machine';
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
    };
    expect(gameReducer(view, { type: 'travel' })).toEqual({ phase: 'travel', totalPoints: 0 });
  });

  it('un fallo muestra el error y retry vuelve a cargar', () => {
    const failed = gameReducer(question(), { type: 'failed', message: 'Sin conexión' });
    expect(failed).toEqual({ phase: 'error', message: 'Sin conexión' });
    expect(gameReducer(failed, { type: 'retry' })).toEqual({ phase: 'loading' });
  });
});
