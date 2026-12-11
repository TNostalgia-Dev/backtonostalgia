// HUD de la partida (spec game-stage): año alcanzado, una marca por pregunta y
// puntos. La marca de una pregunta cerrada (y ya saltada) toma el color de su
// mejor nivel, o se apaga si no acertó nada.
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect } from 'react';
import { TIER_INFO } from '../domain/tiers';
import { hudProgress, QUESTIONS_PER_DAY, type ClosedQuestion } from './machine';
import { prefersReducedMotion } from './travel';

/** Lo que tardan el año y los puntos en rodar, si no se dice otra cosa. */
const ROLL_MS = 2000;
/** Arranca despacio con la aceleración, rueda constante en las estelas y se posa al final. */
const ROLL_EASE = [0.6, 0, 0.4, 1] as const;

/**
 * Un número del HUD rueda hasta el nuevo valor durante el salto, para llegar
 * con él. Con movimiento reducido cambia de golpe.
 */
function useRolling(target: number, ms: number) {
  const value = useMotionValue(target);
  const rounded = useTransform(value, (v) => Math.round(v));
  useEffect(() => {
    if (prefersReducedMotion()) {
      value.jump(target);
      return;
    }
    const controls = animate(value, target, { duration: ms / 1000, ease: ROLL_EASE });
    return () => {
      controls.stop();
    };
    // ms no reinicia la animación en curso: solo cuenta al cambiar el valor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, target]);
  return rounded;
}

interface HudProps {
  challengeYear: number;
  closed: readonly ClosedQuestion[];
  /** Pregunta en curso (lectura, respuesta o revelado). */
  current: number;
  /** Pregunta en revelado: aún no cuenta para el año ni para su marca. */
  revealing: number | null;
  /** Duración del rodar del año y los puntos (la del salto en curso). */
  rollMs?: number;
}

export function Hud({ challengeYear, closed, current, revealing, rollMs = ROLL_MS }: HudProps) {
  const { year, points } = hudProgress(challengeYear, closed, revealing);
  const shownYear = useRolling(year, rollMs);
  const shownPoints = useRolling(points, rollMs);
  const marks = Array.from({ length: QUESTIONS_PER_DAY }, (_, i) => {
    const position = i + 1;
    const done = position === revealing ? undefined : closed.find((q) => q.position === position);
    if (done !== undefined) {
      return done.bestTier === null
        ? { position, state: 'empty', label: 'sin aciertos' }
        : { position, state: done.bestTier, label: TIER_INFO[done.bestTier].label };
    }
    return position === current
      ? { position, state: 'current', label: 'en curso' }
      : { position, state: 'pending', label: 'pendiente' };
  });

  return (
    <div
      className="flex items-center justify-center gap-5 sm:gap-8 lg:mx-auto lg:w-full lg:max-w-2xl lg:justify-between"
      aria-label="Viaje"
    >
      <p className="font-display neon-text text-accent-2 text-3xl leading-none font-black italic tabular-nums sm:text-4xl">
        <span className="sr-only">Año </span>
        <motion.span data-testid="hud-year">{shownYear}</motion.span>
      </p>
      <ol className="flex gap-2" aria-label="Preguntas">
        {marks.map((mark) => (
          <li
            key={mark.position}
            data-state={mark.state}
            aria-label={`Pregunta ${String(mark.position)}: ${mark.label}`}
            className="hud-mark"
          />
        ))}
      </ol>
      <p className="text-ink text-xl leading-none tabular-nums sm:text-2xl">
        <motion.span data-testid="hud-points">{shownPoints}</motion.span>{' '}
        <span className="text-muted">pts</span>
      </p>
    </div>
  );
}
