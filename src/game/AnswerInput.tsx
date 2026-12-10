// Campo de respuesta (spec answer-input):
//   * Enter envía; las inválidas avisan y mantienen el texto para corregirlo;
//   * las repetidas dicen "Ya la tienes" (se detectan al instante en local);
//   * no se ve la lista de aceptadas ni su rareza: la palabra aceptada sale
//     volando hacia el horizonte (spec game-stage) y el contador lo lleva el dock;
//   * si no es válida, se pide una sugerencia: si la hay, el campo pasa a
//     contenerla y se muestra "¿Querías decir X?" (se envía con Enviar o con un
//     toque), sin aviso de error;
//   * tras enviar (botón, Enter o sugerencia), el foco vuelve al campo para
//     escribir la siguiente sin tocarlo; en el móvil el teclado no se cierra.
import { AnimatePresence, motion } from 'motion/react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { buttonClasses } from '../components/buttonStyles';
import { normalize } from '../domain/normalize';
import { prefersReducedMotion } from './travel';
import type { SubmitResult } from './types';

const FEEDBACK_MS = 1500;

/** Al tocar un botón, el campo no pierde el foco: en el móvil no se cierra el teclado. */
function keepInputFocus(event: MouseEvent) {
  event.preventDefault();
}

type Feedback = { kind: 'accepted'; label: string } | { kind: 'duplicate' } | { kind: 'invalid' };

const FEEDBACK_TEXT = {
  accepted: '¡Dentro!',
  duplicate: 'Ya la tienes',
  invalid: 'No está en la lista',
};

interface AnswerInputProps {
  disabled: boolean;
  /** Se acabó el tiempo (deshabilitado por cierre, no por lectura). */
  closed?: boolean;
  accepted: readonly string[];
  onSubmit: (text: string) => Promise<SubmitResult>;
  onSuggest: (text: string, signal: AbortSignal) => Promise<string | null>;
  /** Para los efectos de sonido. */
  onFeedback?: (kind: Feedback['kind']) => void;
  /** Antes del campo, en la misma fila (el anillo del tiempo). */
  leading?: ReactNode;
  /** Últimos segundos: el borde del campo pasa a rojo. */
  warning?: boolean;
}

/** Palabra aceptada que se aleja hacia el horizonte. */
interface Flight {
  id: number;
  label: string;
}

export function AnswerInput({
  disabled,
  closed = false,
  accepted,
  onSubmit,
  onSuggest,
  onFeedback,
  leading,
  warning = false,
}: AnswerInputProps) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const flightId = useRef(0);
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // Sugerencia junto al texto (normalizado) para el que se pidió: solo se
  // muestra mientras el jugador no cambie lo escrito.
  const [suggested, setSuggested] = useState<{ forText: string; label: string | null } | null>(
    null,
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const acceptedKeys = new Set(accepted.map(normalize));

  // Al acabar la lectura, el campo se habilita y recibe el foco.
  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  // El aviso desaparece solo.
  useEffect(() => {
    if (feedback === null) return;
    const id = window.setTimeout(() => {
      setFeedback(null);
    }, FEEDBACK_MS);
    return () => {
      window.clearTimeout(id);
    };
  }, [feedback]);

  // Consulta de sugerencia en curso: la cancela un nuevo envío o desmontar.
  const suggestRef = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      suggestRef.current?.abort();
    },
    [],
  );

  const normalizedText = normalize(text);
  const alreadyGiven = acceptedKeys.has(normalizedText);

  /**
   * Envía answer. typed es lo que había en el campo: se vacía al momento para
   * escribir la siguiente, y si no es válida vuelve al campo para corregirla
   * (salvo que el jugador ya esté escribiendo otra).
   */
  const suggestion =
    !disabled && !alreadyGiven && suggested?.forText === normalizedText ? suggested.label : null;

  async function send(answer: string, typed: string = answer) {
    if (disabled || normalize(answer) === '') return;
    setText((current) => (current === typed ? '' : current));
    if (acceptedKeys.has(normalize(answer))) {
      setFeedback({ kind: 'duplicate' });
      onFeedback?.('duplicate');
      return;
    }
    const result = await onSubmit(answer);
    if (result.status === 'accepted') {
      setFeedback({ kind: 'accepted', label: result.label });
      onFeedback?.('accepted');
      // Con movimiento reducido no hay vuelo: bastan "¡Dentro!" y el contador.
      if (!prefersReducedMotion()) {
        flightId.current += 1;
        const id = flightId.current;
        setFlights((list) => [...list, { id, label: result.label }]);
      }
    } else if (result.status === 'duplicate') {
      setFeedback({ kind: 'duplicate' });
      onFeedback?.('duplicate');
    } else if (result.status === 'invalid') {
      suggestRef.current?.abort();
      const controller = new AbortController();
      suggestRef.current = controller;
      const label = await onSuggest(normalize(answer), controller.signal).catch(() => null);
      if (controller.signal.aborted) return;
      if (label === null) {
        setFeedback({ kind: 'invalid' });
        onFeedback?.('invalid');
        setText((current) => (current === '' ? typed : current));
      } else {
        // Con sugerencia no hay aviso de error: el chip ya lo explica.
        setFeedback(null);
        setText((current) => (current === '' ? label : current));
        setSuggested({ forText: normalize(label), label });
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Síncrono, dentro del gesto: iOS solo abre el teclado así.
    inputRef.current?.focus();
    void send(text);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1">
        {suggestion !== null && (
          <button
            type="button"
            onMouseDown={keepInputFocus}
            onClick={() => {
              inputRef.current?.focus();
              setSuggested(null);
              void send(suggestion, text);
            }}
            className="border-accent-2 text-accent-2 rounded-sm border border-dashed px-3 py-1 text-xl"
          >
            ¿Querías decir <strong>{suggestion}</strong>?
          </button>
        )}

        <p role="status" aria-live="polite" className="text-xl">
          {feedback?.kind === 'accepted' && (
            <span className="text-accent-2">{FEEDBACK_TEXT.accepted}</span>
          )}
          {feedback?.kind === 'duplicate' && (
            <span className="text-accent">{FEEDBACK_TEXT.duplicate}</span>
          )}
          {feedback?.kind === 'invalid' && (
            <span className="text-danger">{FEEDBACK_TEXT.invalid}</span>
          )}
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        {leading}
        <label htmlFor="answer" className="sr-only">
          Tu respuesta
        </label>
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            id="answer"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
            disabled={disabled}
            // Ninguna respuesta pasa de 100 caracteres (spec answer-input).
            maxLength={100}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            placeholder={
              disabled ? (closed ? 'Se acabó el tiempo' : 'Lee la pregunta…') : 'Escribe aquí'
            }
            aria-invalid={feedback?.kind === 'invalid' || undefined}
            className={`bg-surface/80 font-body text-ink min-h-12 ${flights.length > 0 ? 'placeholder:text-transparent' : 'placeholder:text-muted'} w-full rounded-sm border-2 px-3 py-2 text-2xl transition-colors disabled:opacity-50 ${
              feedback?.kind === 'invalid'
                ? 'border-danger motion-safe:animate-[shake_0.3s]'
                : warning
                  ? 'border-danger'
                  : 'border-line focus:border-accent'
            }`}
          />
          {/* La palabra aceptada sale del campo hacia el horizonte y se desvanece. */}
          <AnimatePresence>
            {flights.map((flight) => (
              <motion.span
                key={flight.id}
                aria-hidden="true"
                initial={{ opacity: 1, y: 0, scale: 1 }}
                animate={{ opacity: 0, y: -180, scale: 0.35 }}
                transition={{ duration: 0.45, ease: [0.4, 0, 1, 1] }}
                onAnimationComplete={() => {
                  setFlights((list) => list.filter((f) => f.id !== flight.id));
                }}
                className="font-body text-accent-2 neon-text pointer-events-none absolute top-2 left-3 text-2xl whitespace-nowrap"
              >
                {flight.label}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
        <button
          type="submit"
          disabled={disabled}
          onMouseDown={keepInputFocus}
          className={buttonClasses('primary', 'px-4')}
        >
          Enviar
        </button>
      </form>
    </div>
  );
}
