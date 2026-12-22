// Pantalla de una pregunta (spec game-stage): la tarjeta del enunciado, con
// "Empieza en" debajo y la cuenta de lectura en grande en el centro, y, abajo, el dock de una fila con el anillo del tiempo, el
// campo y el botón de enviar; debajo, la barra de tiempo y el contador. En los
// últimos 10 s el anillo, el campo y la barra pasan a rojo y los bordes de la
// pantalla se tiñen.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useAudio } from '../audio/audioContext';
import { streakStep } from '../audio/effects';
import { AnswerInput } from './AnswerInput';
import { secondsLeft, useServerNow } from './clock';
import type { ActiveQuestion } from './machine';
import { prefersReducedMotion } from './travel';
import type { GameActions } from './useGameMachine';

const WARN_AT = 10;
const RING_R = 21;
const RING_C = 2 * Math.PI * RING_R;
const ARRIVE = [0.16, 1, 0.3, 1] as const;
/** Lo que dura "¡YA!" en pantalla al empezar el reloj (su animación dura 0,9 s). */
const GO_MS = 900;

/** Entrada tras el salto, sin ella con movimiento reducido. */
function enter(y: number) {
  return prefersReducedMotion() ? false : { opacity: 0, y };
}

/**
 * Cuenta de la lectura en grande, en el centro: cada número aparece, crece y
 * se apaga antes de que llegue el siguiente; al empezar el reloj, "¡YA!".
 * Decorativa: el lector de pantalla tiene la cuenta junto a "Empieza en" y el
 * campo recibe el foco. Con movimiento reducido, fija.
 */
function ReadingCount({ n, reduced }: { n: number | string; reduced: boolean }) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 grid place-items-center"
      aria-hidden="true"
    >
      <motion.span
        key={n}
        data-testid="reading-count"
        initial={reduced ? false : { opacity: 0, scale: 0.7 }}
        animate={
          reduced
            ? undefined
            : {
                opacity: [0, 1, 1, 0],
                scale: [0.7, 1, 1.05, 1.35],
              }
        }
        transition={{ duration: 0.9, times: [0, 0.18, 0.5, 1], ease: 'easeOut' }}
        className={`font-display neon-text text-accent-2 leading-none font-black italic tabular-nums ${typeof n === 'number' ? 'text-[9rem] sm:text-[12rem]' : 'text-[7rem] sm:text-[10rem]'}`}
      >
        {n}
      </motion.span>
    </div>
  );
}

function TimeRing({
  seconds,
  fraction,
  warning,
}: {
  seconds: number;
  fraction: number;
  warning: boolean;
}) {
  return (
    <div
      role="timer"
      aria-label={`Tiempo para responder: ${String(seconds)} segundos`}
      data-warning={warning || undefined}
      className={`relative grid size-12 shrink-0 place-items-center ${warning ? 'text-danger' : 'text-accent-2'}`}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={RING_R} fill="none" strokeWidth="3" className="stroke-line" />
        <circle
          cx="24"
          cy="24"
          r={RING_R}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={RING_C}
          strokeDashoffset={RING_C * (1 - fraction)}
          className="transition-[stroke-dashoffset] duration-200 ease-linear"
        />
      </svg>
      <span className="font-display text-lg leading-none font-bold tabular-nums">{seconds}</span>
    </div>
  );
}

interface QuestionStageProps {
  question: ActiveQuestion;
  offset: number;
  actions: GameActions;
}

export function QuestionStage({ question, offset, actions }: QuestionStageProps) {
  const now = useServerNow(offset);
  const reading = now < question.readingEndsAt;
  const timeUp = now >= question.endsAt;
  const { finish } = actions;
  const { playEffect } = useAudio();
  const totalMs = question.endsAt - question.readingEndsAt;
  const leftMs = reading ? totalMs : Math.max(0, question.endsAt - now);
  const seconds = reading ? Math.round(totalMs / 1000) : secondsLeft(question.endsAt, now);
  const warning = !reading && seconds <= WARN_AT;
  const fraction = totalMs > 0 ? leftMs / totalMs : 0;
  const count = question.accepted.length;
  // Al cerrarse, el cristal y el dock se van y el enunciado espera al revelado,
  // que lo sube a su sitio (mismo layoutId en StarReveal).
  const closing = question.closing || timeUp;
  const reduced = prefersReducedMotion();
  const readingLeft = secondsLeft(question.readingEndsAt, now);

  // Fin del tiempo: se cierra la pregunta (el servidor ya no acepta respuestas).
  useEffect(() => {
    if (timeUp) void finish();
  }, [timeUp, finish]);

  // Cuenta de lectura: un pitido por número y "¡YA!" al acabar, solo si se
  // vio la cuenta (al volver a una pregunta empezada no suena). Suena al
  // cambiar el número, no al repetirse el efecto (modo estricto).
  const counted = useRef<number | null>(null);
  useEffect(() => {
    if (reading) {
      if (counted.current === readingLeft) return;
      counted.current = readingLeft;
      playEffect('count');
    } else if (counted.current !== null) {
      counted.current = null;
      playEffect('go');
    }
  }, [reading, readingLeft, playEffect]);

  // Un tic por segundo en los últimos 10 s.
  useEffect(() => {
    if (!reading && seconds > 0 && seconds <= WARN_AT) playEffect('tick');
  }, [reading, seconds, playEffect]);

  return (
    <>
      {warning && !closing && <div className="edge-alert" aria-hidden="true" />}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-start overflow-y-auto pt-4 pb-4">
        <motion.div
          initial={enter(12)}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: ARRIVE }}
          data-closing={closing || undefined}
          className="stage-card flex w-full max-w-2xl flex-col items-center text-center"
        >
          <motion.h2
            layoutId={`prompt-${String(question.position)}`}
            className="font-display text-ink text-2xl leading-tight font-semibold text-balance sm:text-4xl"
          >
            {question.prompt}
          </motion.h2>
        </motion.div>
        {/* Durante la lectura, "Empieza en" bajo la tarjeta y la cuenta en grande en el centro. */}
        <AnimatePresence initial={false}>
          {reading && (
            <motion.p
              key="starts"
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.25, ease: 'easeIn' }}
              className="text-muted mt-3 text-base tracking-wide sm:text-lg"
            >
              Empieza en<span className="sr-only"> {readingLeft}</span>
            </motion.p>
          )}
        </AnimatePresence>
        {/* Tras el 1, "¡YA!" durante GO_MS (no al volver a una pregunta ya empezada). */}
        {now < question.readingEndsAt + GO_MS && !closing && (
          <ReadingCount n={reading ? readingLeft : '¡YA!'} reduced={reduced} />
        )}
      </div>

      <motion.div
        initial={enter(16)}
        animate={closing ? { opacity: 0, y: 16 } : { opacity: 1, y: 0 }}
        transition={
          closing
            ? { duration: reduced ? 0 : 0.2, ease: 'easeIn' }
            : { duration: 0.4, delay: 0.08, ease: ARRIVE }
        }
        className="mx-auto flex w-full max-w-2xl flex-col gap-2"
      >
        <AnswerInput
          disabled={reading || closing}
          closed={closing}
          accepted={question.accepted}
          onSubmit={actions.submit}
          onSuggest={actions.suggest}
          onFeedback={(kind) => {
            // Racha: cada acierto de la pregunta, un semitono más agudo.
            if (kind === 'accepted') playEffect('accepted', streakStep(count));
            else playEffect('rejected');
          }}
          leading={<TimeRing seconds={seconds} fraction={fraction} warning={warning} />}
          warning={warning}
        />
        <div className="flex items-center gap-3">
          <div className="bg-line/60 h-1.5 flex-1 overflow-hidden rounded-full" aria-hidden="true">
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-200 ease-linear ${warning ? 'bg-danger' : 'bg-accent-2'}`}
              style={{ width: `${String(fraction * 100)}%` }}
            />
          </div>
          <p className="text-muted text-lg whitespace-nowrap tabular-nums">
            <span className="text-ink">{count}</span> {count === 1 ? 'respuesta' : 'respuestas'}
          </p>
        </div>
      </motion.div>
    </>
  );
}
