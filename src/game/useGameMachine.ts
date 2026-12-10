// Conecta el reducer de la partida con las RPC.
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { serverOffset } from './clock';
import { GameFailure } from './gameApi';
import {
  closedFromToday,
  closedQuestion,
  gameReducer,
  initialView,
  viewFromToday,
  type ClosedQuestion,
  type GameView,
} from './machine';
import type { GameApi, SubmitResult } from './types';

export interface GameActions {
  start: (position: number) => Promise<void>;
  submit: (text: string) => Promise<SubmitResult>;
  suggest: (text: string, signal: AbortSignal) => Promise<string | null>;
  /** Fin del tiempo (o el servidor ya la dio por cerrada). Solo cierra una vez. */
  finish: () => Promise<void>;
  travel: () => void;
  retry: () => void;
}

function message(reason: unknown): string {
  return reason instanceof GameFailure
    ? reason.message
    : 'No se ha podido conectar con el juego. Inténtalo de nuevo.';
}

/**
 * Estado de la partida, desfase con el reloj del servidor y acciones. Se activa cuando enabled es true (hay sesión).
 * Con autostart, si el día está sin empezar, inicia la pregunta 1 nada más cargar.
 */
export function useGameMachine(
  api: GameApi,
  enabled = true,
  autostart = false,
): {
  view: GameView;
  offset: number;
  challengeDate: string | null;
  /** Preguntas ya cerradas, para el HUD. */
  closed: ClosedQuestion[];
  actions: GameActions;
} {
  const [view, dispatch] = useReducer(gameReducer, initialView);
  const [offset, setOffset] = useState(0);
  const [loadCount, setLoadCount] = useState(0);
  const [challengeDate, setChallengeDate] = useState<string | null>(null);
  const [closed, setClosed] = useState<ClosedQuestion[]>([]);
  // Las acciones leen el estado más reciente sin volver a crearse.
  const viewRef = useRef(view);
  useLayoutEffect(() => {
    viewRef.current = view;
  }, [view]);

  const start = useCallback(
    async (position: number) => {
      dispatch({ type: 'starting', position });
      try {
        const attempt = await api.startQuestion(position);
        setOffset(serverOffset(attempt.server_now));
        dispatch({ type: 'started', attempt });
      } catch (reason) {
        dispatch({ type: 'failed', message: message(reason) });
      }
    },
    [api],
  );

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    api.getToday().then(
      (today) => {
        if (!active) return;
        setOffset(serverOffset(today.server_now));
        setChallengeDate(today.challenge_date);
        setClosed(closedFromToday(today));
        dispatch({ type: 'loaded', today });
        // Aquí y no en un efecto aparte: active ya evita el doble arranque de
        // StrictMode, y "Reintentar" vuelve a pasar por esta carga.
        if (autostart && viewFromToday(today).phase === 'ready') void start(1);
      },
      (reason: unknown) => {
        if (active) dispatch({ type: 'failed', message: message(reason) });
      },
    );
    return () => {
      active = false;
    };
  }, [api, enabled, autostart, start, loadCount]);

  const finish = useCallback(async () => {
    const current = viewRef.current;
    if (current.phase !== 'question' || current.question.closing) return;
    // Marca el cierre ya, sin esperar al render: dos llamadas seguidas (fin del
    // tiempo y una respuesta que llega cerrada) no deben cerrar dos veces.
    viewRef.current = { ...current, question: { ...current.question, closing: true } };
    dispatch({ type: 'closing' });
    try {
      const result = await api.finishQuestion(current.question.attemptId);
      dispatch({ type: 'finished', result });
      setClosed((list) =>
        list.some((q) => q.position === result.position)
          ? list
          : [...list, closedQuestion(result.position, result.reveal)],
      );
    } catch (reason) {
      dispatch({ type: 'failed', message: message(reason) });
    }
  }, [api]);

  const submit = useCallback(
    async (text: string): Promise<SubmitResult> => {
      const current = viewRef.current;
      if (current.phase !== 'question' || current.question.closing) return { status: 'closed' };
      try {
        const result = await api.submitAnswer(current.question.attemptId, text);
        if (result.status === 'accepted') {
          dispatch({ type: 'accepted', label: result.label });
        } else if (result.status === 'closed') {
          await finish();
        }
        return result;
      } catch (reason) {
        dispatch({ type: 'failed', message: message(reason) });
        return { status: 'closed' };
      }
    },
    [api, finish],
  );

  const suggest = useCallback(
    (text: string, signal: AbortSignal) => {
      const current = viewRef.current;
      if (current.phase !== 'question') return Promise.resolve(null);
      return api.suggestAnswer(current.question.attemptId, text, signal);
    },
    [api],
  );

  const travel = useCallback(() => {
    dispatch({ type: 'travel' });
  }, []);

  const retry = useCallback(() => {
    dispatch({ type: 'retry' });
    setLoadCount((n) => n + 1);
  }, []);

  return {
    view,
    offset,
    challengeDate,
    closed,
    actions: { start, submit, suggest, finish, travel, retry },
  };
}
