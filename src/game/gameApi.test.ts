import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GameClient } from '../api/supabase';
import { createGameApi, GameFailure, gameErrorMessage } from './gameApi';
import { useGameApi } from './gameContext';

/** Cliente falso: cada rpc devuelve un "builder" que se puede esperar y cancelar. */
function fakeClient(result: { data: unknown; error: { message: string } | null }) {
  const abortSignal = vi.fn();
  const builder = {
    abortSignal: abortSignal.mockImplementation(() => builder),
    then: (resolve: (value: typeof result) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
  const rpc = vi.fn(() => builder);
  return { client: { rpc } as unknown as GameClient, rpc, abortSignal };
}

describe('createGameApi', () => {
  it('llama a cada RPC con sus parámetros', async () => {
    const { client, rpc } = fakeClient({ data: { ok: true }, error: null });
    const api = createGameApi(client);

    await api.getToday();
    await api.startQuestion(2);
    await api.submitAnswer(7, 'Kiwi');
    await api.finishQuestion(7);

    expect(rpc.mock.calls).toEqual([
      ['get_today'],
      ['start_question', { p_position: 2 }],
      ['submit_answer', { p_attempt_id: 7, p_text: 'Kiwi' }],
      ['finish_question', { p_attempt_id: 7 }],
    ]);
  });

  it('pide los resultados del día actual o de una fecha', async () => {
    const { client, rpc } = fakeClient({ data: null, error: null });
    const api = createGameApi(client);
    await expect(api.getDayResults()).resolves.toBeNull();
    await api.getDayResults('2030-03-12');
    expect(rpc.mock.calls).toEqual([
      ['get_day_results', {}],
      ['get_day_results', { p_date: '2030-03-12' }],
    ]);
  });

  it('pide las estadísticas del jugador', async () => {
    const { client, rpc } = fakeClient({ data: { days_played: 3 }, error: null });
    await expect(createGameApi(client).getMyStats()).resolves.toEqual({ days_played: 3 });
    expect(rpc).toHaveBeenCalledWith('get_my_stats');
  });

  it('devuelve los datos de la RPC', async () => {
    const { client } = fakeClient({ data: { status: 'invalid' }, error: null });
    await expect(createGameApi(client).submitAnswer(7, 'x')).resolves.toEqual({
      status: 'invalid',
    });
  });

  it('traduce los errores de las RPC', async () => {
    const { client } = fakeClient({ data: null, error: { message: 'play_completed' } });
    await expect(createGameApi(client).startQuestion(1)).rejects.toThrow(
      new GameFailure('Ya has jugado el reto de hoy.'),
    );
  });

  it('las sugerencias se pueden cancelar', async () => {
    const { client, rpc, abortSignal } = fakeClient({ data: 'Cartera', error: null });
    const controller = new AbortController();
    await expect(createGameApi(client).suggestAnswer(7, 'cartet', controller.signal)).resolves.toBe(
      'Cartera',
    );
    expect(rpc).toHaveBeenCalledWith('suggest_answer', { p_attempt_id: 7, p_text: 'cartet' });
    expect(abortSignal).toHaveBeenCalledWith(controller.signal);
  });

  it('una sugerencia que falla no se muestra', async () => {
    const { client } = fakeClient({ data: null, error: { message: 'AbortError' } });
    await expect(
      createGameApi(client).suggestAnswer(7, 'cartet', new AbortController().signal),
    ).resolves.toBeNull();
  });
});

describe('gameErrorMessage', () => {
  it.each([
    ['question_in_progress', 'Ya tienes una pregunta en marcha.'],
    ['question_out_of_order', 'Las preguntas se juegan en orden.'],
    ['not_authenticated', 'Tu sesión ha caducado. Recarga la página.'],
    ['algo raro', 'No se ha podido conectar con el juego. Inténtalo de nuevo.'],
  ])('%s → %s', (code, message) => {
    expect(gameErrorMessage({ message: code })).toBe(message);
  });
});

describe('useGameApi', () => {
  it('falla fuera de su contexto', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderHook(() => useGameApi())).toThrow('useGameApi necesita un <GameApiContext>');
  });
});
