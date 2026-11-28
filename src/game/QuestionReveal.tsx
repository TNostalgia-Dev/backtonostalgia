// Revelado de una pregunta al cerrarla (spec rarity-scoring): nivel y puntos de
// cada respuesta, total de la pregunta y la Reliquia, destacada si el jugador
// la encontró o mostrada si no.
import { TIER_INFO } from '../domain/tiers';
import type { Reveal } from './types';

interface QuestionRevealProps {
  position: number;
  prompt: string;
  reveal: Reveal;
}

export function QuestionReveal({ position, prompt, reveal }: QuestionRevealProps) {
  // De más a menos puntos; a igualdad, en el orden en que las dio.
  const answers = reveal.answers
    .map((answer, index) => ({ ...answer, index }))
    .sort((a, b) => b.points - a.points || a.index - b.index);

  return (
    <section aria-labelledby={`reveal-${String(position)}`} className="flex flex-col gap-4">
      <p className="text-muted">Pregunta {position} de 3</p>
      <h2
        id={`reveal-${String(position)}`}
        className="font-display text-xl leading-snug font-semibold sm:text-2xl"
      >
        {prompt}
      </h2>
      <p
        className="font-display text-accent neon-text text-3xl font-black italic"
        aria-label={`Total de la pregunta: ${String(reveal.points)} puntos`}
      >
        +{reveal.points} {reveal.points === 1 ? 'punto' : 'puntos'}
      </p>

      {answers.length === 0 ? (
        <p>No acertaste ninguna respuesta.</p>
      ) : (
        <ul aria-label="Tus respuestas" className="flex flex-col gap-2">
          {answers.map((answer) => {
            const info = TIER_INFO[answer.tier];
            const isReliquia = answer.tier === 'reliquia';
            return (
              <li
                key={answer.label}
                data-reliquia={isReliquia || undefined}
                className={`flex items-center justify-between gap-3 rounded-sm border px-3 py-1 text-xl ${
                  isReliquia
                    ? 'border-accent-2 bg-accent-2/10 text-accent-2 shadow-[0_0_18px_-4px_var(--color-accent-2)] motion-safe:animate-pulse'
                    : 'border-line'
                }`}
              >
                <span>
                  <span aria-hidden="true">{info.emoji}</span> {answer.label}
                </span>
                <span className={isReliquia ? '' : 'text-muted'}>
                  {info.label} · +{answer.points}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {reveal.found_reliquia ? (
        <p className="font-display text-accent-2 neon-text text-base font-extrabold uppercase italic">
          ¡Encontraste la Reliquia!
        </p>
      ) : (
        <p className="text-xl">
          La Reliquia era: <strong className="text-accent-2">{reveal.reliquia}</strong>
        </p>
      )}
    </section>
  );
}
