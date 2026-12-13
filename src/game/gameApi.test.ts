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

const BUCKET_URL = 'https://x.supabase.co/storage/v1/object/public/year-facts';

/** Cliente falso con Storage: getPublicUrl compone la URL como supabase-js. */
function storageClient() {
  const getPublicUrl = vi.fn((path: string) => ({ data: { publicUrl: `${BUCKET_URL}/${path}` } }));
  const from = vi.fn(() => ({ getPublicUrl }));
  const rpc = vi.fn();
  return { client: { rpc, storage: { from } } as unknown as GameClient, from, rpc };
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

  it('llama a las RPC del nombre y del ranking con sus parámetros', async () => {
    const { client, rpc } = fakeClient({ data: { status: 'ok' }, error: null });
    const api = createGameApi(client);

    await api.getMyProfile();
    await api.setUsername('Lucía');
    await api.clearUsername();
    await api.getRanking('week');

    expect(rpc.mock.calls).toEqual([
      ['get_my_profile'],
      ['set_username', { p_username: 'Lucía' }],
      ['clear_username'],
      ['get_ranking', { p_period: 'week' }],
    ]);
  });

  it('llama a las RPC de los grupos con sus parámetros', async () => {
    const { client, rpc } = fakeClient({ data: { status: 'ok' }, error: null });
    const api = createGameApi(client);

    await api.getMyGroups();
    await api.createGroup('Curro', 'El Jefe');
    await api.findGroup('ABC-DEF');
    await api.joinGroup('ABCDEF', 'Lucía');
    await api.getGroup(7);
    await api.getGroupRanking(7, 'month');
    await api.getMemberAnswers(7, 101);
    await api.setGroupNickname(7, 'Jefazo');
    await api.renameGroup(7, 'Oficina');
    await api.leaveGroup(7);
    await api.expelMember(7, 102);

    expect(rpc.mock.calls).toEqual([
      ['get_my_groups'],
      ['create_group', { p_name: 'Curro', p_nickname: 'El Jefe' }],
      ['find_group', { p_code: 'ABC-DEF' }],
      ['join_group', { p_code: 'ABCDEF', p_nickname: 'Lucía' }],
      ['get_group', { p_group_id: 7 }],
      ['get_group_ranking', { p_group_id: 7, p_period: 'month' }],
      ['get_member_answers', { p_group_id: 7, p_member_id: 101 }],
      ['set_group_nickname', { p_group_id: 7, p_nickname: 'Jefazo' }],
      ['rename_group', { p_group_id: 7, p_name: 'Oficina' }],
      ['leave_group', { p_group_id: 7 }],
      ['expel_member', { p_group_id: 7, p_member_id: 102 }],
    ]);
  });

  it('un error del servidor conserva su código, como not_a_member', async () => {
    const { client } = fakeClient({ data: null, error: { message: 'not_a_member' } });
    const failure = await createGameApi(client)
      .getGroup(7)
      .catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(GameFailure);
    expect(failure).toMatchObject({ code: 'not_a_member', message: 'Ya no estás en este grupo.' });
  });

  it('devuelve el resultado de set_username tal cual, también si el nombre está cogido', async () => {
    const { client } = fakeClient({ data: { status: 'taken' }, error: null });
    await expect(createGameApi(client).setUsername('david')).resolves.toEqual({ status: 'taken' });
  });

  it('pide las estadísticas del jugador', async () => {
    const { client, rpc } = fakeClient({ data: { days_played: 3 }, error: null });
    await expect(createGameApi(client).getMyStats()).resolves.toEqual({ days_played: 3 });
    expect(rpc).toHaveBeenCalledWith('get_my_stats');
  });

  it('construye la URL pública de la imagen de un hecho en el bucket year-facts', () => {
    const { client, from } = storageClient();
    expect(createGameApi(client).factImageUrl('1934/1934-03-ab12cd34.webp')).toBe(
      `${BUCKET_URL}/1934/1934-03-ab12cd34.webp`,
    );
    expect(from).toHaveBeenCalledWith('year-facts');
  });

  it('lee los créditos de una década del fichero público credits/<década>.json, sin RPC', async () => {
    const { client, rpc } = storageClient();
    const credits = [
      {
        year: 1987,
        text: 'x',
        author: 'A',
        license: 'CC0 1.0',
        license_url: null,
        page_url: 'https://c.org',
      },
    ];
    const fetchImpl = vi.fn(() => Promise.resolve(Response.json(credits)));
    await expect(createGameApi(client, fetchImpl).getImageCredits(1980)).resolves.toEqual(credits);
    expect(fetchImpl).toHaveBeenCalledWith(`${BUCKET_URL}/credits/1980.json`);
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([400, 404])(
    'una década sin fichero de créditos (HTTP %i) no tiene créditos',
    async (status) => {
      const { client } = storageClient();
      const fetchImpl = vi.fn(() => Promise.resolve(new Response('{}', { status })));
      await expect(createGameApi(client, fetchImpl).getImageCredits(1800)).resolves.toEqual([]);
    },
  );

  it('si los créditos no se pueden leer, falla con un mensaje para el jugador', async () => {
    const { client } = storageClient();
    const failing = vi.fn(() => Promise.resolve(new Response('', { status: 500 })));
    await expect(createGameApi(client, failing).getImageCredits(1980)).rejects.toThrow(
      'No se han podido cargar los créditos. Inténtalo de nuevo.',
    );
    const offline = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(createGameApi(client, offline).getImageCredits(1980)).rejects.toBeInstanceOf(
      GameFailure,
    );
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
      new GameFailure('Ya has jugado el reto de hoy.', 'play_completed'),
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
    ['question_in_progress', 'Ya tienes un tema en marcha.'],
    ['question_out_of_order', 'Los temas se juegan en orden.'],
    ['question_not_found', 'Este tema no existe.'],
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
