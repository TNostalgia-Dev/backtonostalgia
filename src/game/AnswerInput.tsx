// Campo de respuesta (spec answer-input):
//   * Enter envía; las inválidas avisan y mantienen el texto para corregirlo;
//   * las repetidas dicen "Ya la tienes" (se detectan al instante en local);
//   * debajo, la lista de aceptadas, sin rareza;
//   * sugerencia de autocompletado con debounce de 200 ms y cancelación de la
//     consulta anterior; se acepta con un toque o con Tab y se envía.
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { buttonClasses } from '../components/buttonStyles';
import { normalize } from '../domain/normalize';
import type { SubmitResult } from './types';

export const SUGGEST_DEBOUNCE_MS = 200;
const FEEDBACK_MS = 1500;
const MIN_SUGGEST_LENGTH = 3;

type Feedback = { kind: 'accepted'; label: string } | { kind: 'duplicate' } | { kind: 'invalid' };

const FEEDBACK_TEXT = {
  accepted: (label: string) => `¡Dentro! ${label}`,
  duplicate: 'Ya la tienes',
  invalid: 'No está en la lista',
};

interface AnswerInputProps {
  disabled: boolean;
  accepted: readonly string[];
  onSubmit: (text: string) => Promise<SubmitResult>;
  onSuggest: (text: string, signal: AbortSignal) => Promise<string | null>;
  /** Para los efectos de sonido. */
  onFeedback?: (kind: Feedback['kind']) => void;
}

export function AnswerInput({
  disabled,
  accepted,
  onSubmit,
  onSuggest,
  onFeedback,
}: AnswerInputProps) {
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

  // Sugerencia: espera a que deje de escribir y cancela la consulta anterior.
  const normalizedText = normalize(text);
  const alreadyGiven = acceptedKeys.has(normalizedText);
  useEffect(() => {
    if (disabled || normalizedText.length < MIN_SUGGEST_LENGTH || alreadyGiven) return;
    const controller = new AbortController();
    const id = window.setTimeout(() => {
      onSuggest(normalizedText, controller.signal).then(
        (label) => {
          if (!controller.signal.aborted) setSuggested({ forText: normalizedText, label });
        },
        () => undefined,
      );
    }, SUGGEST_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(id);
      controller.abort();
    };
  }, [normalizedText, alreadyGiven, disabled, onSuggest]);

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
    } else if (result.status === 'duplicate') {
      setFeedback({ kind: 'duplicate' });
      onFeedback?.('duplicate');
    } else if (result.status === 'invalid') {
      setFeedback({ kind: 'invalid' });
      onFeedback?.('invalid');
      setText((current) => (current === '' ? typed : current));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(text);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Tab' && !event.shiftKey && suggestion !== null) {
      event.preventDefault();
      setSuggested(null);
      void send(suggestion, text);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="answer" className="sr-only">
          Tu respuesta
        </label>
        <input
          ref={inputRef}
          id="answer"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          placeholder={disabled ? 'Lee la pregunta…' : 'Escribe aquí'}
          aria-invalid={feedback?.kind === 'invalid' || undefined}
          className={`bg-surface font-body text-ink placeholder:text-muted min-h-12 w-full flex-1 border-2 px-3 py-2 text-2xl disabled:opacity-50 ${
            feedback?.kind === 'invalid'
              ? 'border-danger motion-safe:animate-[shake_0.3s]'
              : 'border-line focus:border-accent'
          }`}
        />
        <button type="submit" disabled={disabled} className={buttonClasses('primary', 'px-4')}>
          Enviar
        </button>
      </form>

      <div className="min-h-10">
        {suggestion !== null && (
          <button
            type="button"
            onClick={() => {
              setSuggested(null);
              void send(suggestion, text);
            }}
            className="border-accent-2 text-accent-2 rounded-sm border border-dashed px-3 py-1 text-xl"
          >
            ¿Querías decir <strong>{suggestion}</strong>? <span className="text-muted">(Tab)</span>
          </button>
        )}
      </div>

      <p role="status" aria-live="polite" className="min-h-7 text-xl">
        {feedback?.kind === 'accepted' && (
          <span className="text-accent-2">{FEEDBACK_TEXT.accepted(feedback.label)}</span>
        )}
        {feedback?.kind === 'duplicate' && (
          <span className="text-accent">{FEEDBACK_TEXT.duplicate}</span>
        )}
        {feedback?.kind === 'invalid' && (
          <span className="text-danger">{FEEDBACK_TEXT.invalid}</span>
        )}
      </p>

      <section aria-labelledby="accepted-title">
        <h3
          id="accepted-title"
          className="font-display text-sm font-semibold tracking-widest uppercase"
        >
          Tus respuestas ({accepted.length})
        </h3>
        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Respuestas aceptadas">
          {accepted.map((label) => (
            <li
              key={label}
              className="border-accent/40 bg-accent/10 rounded-sm border px-2 text-xl"
            >
              {label}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
