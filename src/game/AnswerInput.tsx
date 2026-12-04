// Campo de respuesta (spec answer-input):
//   * Enter envía; las inválidas avisan y mantienen el texto para corregirlo;
//   * las repetidas dicen "Ya la tienes" (se detectan al instante en local);
//   * debajo, la lista de aceptadas, sin rareza;
//   * si no es válida, se pide una sugerencia: si la hay, el campo pasa a
//     contenerla y se muestra "¿Querías decir X?" (se envía con Enviar o con un
//     toque), sin aviso de error;
//   * tras enviar (botón, Enter o sugerencia), el foco vuelve al campo para
//     escribir la siguiente sin tocarlo; en el móvil el teclado no se cierra.
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { buttonClasses } from '../components/buttonStyles';
import { normalize } from '../domain/normalize';
import type { SubmitResult } from './types';

const FEEDBACK_MS = 1500;

/** Al tocar un botón, el campo no pierde el foco: en el móvil no se cierra el teclado. */
function keepInputFocus(event: MouseEvent) {
  event.preventDefault();
}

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
          disabled={disabled}
          // Ninguna respuesta pasa de 100 caracteres (spec answer-input).
          maxLength={100}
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
        <button
          type="submit"
          disabled={disabled}
          onMouseDown={keepInputFocus}
          className={buttonClasses('primary', 'px-4')}
        >
          Enviar
        </button>
      </form>

      <div className="min-h-10">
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
