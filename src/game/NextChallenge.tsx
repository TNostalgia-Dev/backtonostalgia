// Cuenta atrás hasta el siguiente reto (Resultados y portada).
import { useEffect, useRef, useState } from 'react';
import { ButtonLink } from '../components/Button';
import { formatDuration, useServerNow } from './clock';

interface NextChallengeProps {
  /** Hora (ms) del siguiente reto. */
  at: number;
  /** Desfase del reloj del servidor (serverOffset). */
  offset: number;
  /**
   * Si se pasa, al llegar a 0 se llama una sola vez en lugar de ofrecer jugar.
   * Solo se llama si la cuenta atrás ha cruzado el 0 con el componente montado:
   * montado con la hora ya pasada no se llama, y así no hay consultas en bucle.
   */
  onReached?: () => void;
}

export function NextChallenge({ at, offset, onReached }: NextChallengeProps) {
  const now = useServerNow(offset, 1000);
  const [startedBefore] = useState(() => Date.now() + offset < at);
  const fired = useRef(false);
  const reached = now >= at;

  useEffect(() => {
    if (!reached || !startedBefore || onReached === undefined || fired.current) return;
    fired.current = true;
    onReached();
  }, [reached, startedBefore, onReached]);

  if (reached && onReached === undefined) {
    return (
      <div className="flex flex-col gap-3">
        <p>¡Ya hay un reto nuevo!</p>
        <ButtonLink to="/" className="self-start">
          Jugar
        </ButtonLink>
      </div>
    );
  }
  return (
    <p>
      El próximo reto empieza en{' '}
      <span
        role="timer"
        className="font-display text-accent-2 neon-text text-xl font-extrabold whitespace-nowrap italic tabular-nums"
      >
        {formatDuration(at - now)}
      </span>
    </p>
  );
}
