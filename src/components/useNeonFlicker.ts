// Programa los parpadeos del letrero y lleva la letra fundida (design de
// letrero-neon-tubos-fundidos, decisiones 2-4). Las animaciones son solo
// cosméticas: el estado (qué letra está fundida) vive en React, así que todo
// funciona igual sin Element.animate (jsdom).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAudio } from '../audio/audioContext';
import { prefersReducedMotion } from '../game/travel';
import {
  ATTEMPTS,
  IGNITE,
  nextDelay,
  patternDuration,
  planBurst,
  toKeyframes,
  type Pattern,
} from './neonFlicker';

export interface NeonFlickerOptions {
  /** Azar de los parpadeos; solo los tests lo cambian. */
  random?: () => number;
  /** Reloj en ms para la gracia de los primeros 30 s; solo los tests lo cambian. */
  now?: () => number;
}

const defaultNow = () => performance.now();

/** Épocas claras (--decor: 0) y movimiento reducido: el letrero no parpadea. */
function signAtRest(): boolean {
  if (prefersReducedMotion()) return true;
  const decor = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--decor'),
  );
  return decor === 0;
}

export function useNeonFlicker({ random = Math.random, now = defaultNow }: NeonFlickerOptions) {
  const { playEffect } = useAudio();
  const pieces = useRef<(Element | null)[]>([]);
  const running = useRef(new Map<number, Animation>());
  const [fused, setFused] = useState<number | null>(null);
  const fusedRef = useRef<number | null>(null);
  const attempts = useRef(0);

  const play = useCallback((index: number, pattern: Pattern) => {
    const element = pieces.current[index];
    if (element === null || element === undefined || typeof element.animate !== 'function') return;
    running.current.get(index)?.cancel();
    running.current.set(
      index,
      element.animate(toKeyframes(pattern), { duration: patternDuration(pattern) }),
    );
  }, []);

  const fuse = useCallback((index: number | null) => {
    fusedRef.current = index;
    attempts.current = 0;
    setFused(index);
  }, []);

  useEffect(() => {
    const startedAt = now();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
      timer = setTimeout(burst, nextDelay(random));
    };
    const burst = () => {
      if (!signAtRest()) {
        const plan = planBurst(random, {
          elapsedMs: now() - startedAt,
          fusedIndex: fusedRef.current,
        });
        play(plan.piece, plan.pattern);
        if (plan.fuses) fuse(plan.piece);
      }
      schedule();
    };
    // En segundo plano no se programa nada: al volver no hay ráfagas acumuladas.
    const onVisibility = () => {
      clearTimeout(timer);
      if (!document.hidden) schedule();
    };

    if (!document.hidden) schedule();
    document.addEventListener('visibilitychange', onVisibility);
    const animations = running.current;
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const animation of animations.values()) animation.cancel();
      animations.clear();
    };
  }, [random, now, play, fuse]);

  /** Clic en una pieza: solo cuenta en la fundida; al tercer clic se enciende. */
  const onPieceClick = useCallback(
    (index: number) => {
      if (index !== fusedRef.current) return;
      const attempt = attempts.current + 1;
      if (attempt < 3) {
        attempts.current = attempt;
        play(index, attempt === 1 ? ATTEMPTS[0] : ATTEMPTS[1]);
        playEffect(attempt === 1 ? 'spark-1' : 'spark-2');
        return;
      }
      fuse(null);
      play(index, IGNITE);
      playEffect('ignite');
    },
    [play, playEffect, fuse],
  );

  const pieceRef = useCallback(
    (index: number) => (element: Element | null) => {
      pieces.current[index] = element;
    },
    [],
  );

  return { fused, onPieceClick, pieceRef };
}
