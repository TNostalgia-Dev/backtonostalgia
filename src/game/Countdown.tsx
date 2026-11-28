import { formatSeconds } from './clock';

interface CountdownProps {
  /** Segundos restantes. */
  seconds: number;
  label: string;
  /** Avisa (color y animación) a partir de estos segundos. */
  warnAt?: number;
}

export function Countdown({ seconds, label, warnAt = 10 }: CountdownProps) {
  const warning = seconds <= warnAt;
  return (
    <div
      role="timer"
      aria-label={`${label}: ${String(seconds)} segundos`}
      data-warning={warning || undefined}
      className={`font-display neon-text text-4xl font-black italic tabular-nums sm:text-5xl ${
        warning ? 'text-danger motion-safe:animate-pulse' : 'text-accent-2'
      }`}
    >
      {formatSeconds(seconds)}
    </div>
  );
}
