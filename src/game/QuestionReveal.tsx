// Revelado básico de una pregunta (el diseño completo llega con la tarea 8.1).
import { TIER_INFO } from '../domain/tiers';
import type { Reveal } from './types';

interface QuestionRevealProps {
  position: number;
  prompt: string;
  reveal: Reveal;
}

export function QuestionReveal({ position, prompt, reveal }: QuestionRevealProps) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">Pregunta {position} de 3</p>
      <h2 className="font-display text-sm leading-relaxed sm:text-base">{prompt}</h2>
      <p className="font-display text-accent text-2xl">
        {reveal.points} {reveal.points === 1 ? 'punto' : 'puntos'}
      </p>
      {reveal.answers.length === 0 ? (
        <p>No acertaste ninguna respuesta.</p>
      ) : (
        <ul aria-label="Tus respuestas" className="flex flex-col gap-1">
          {reveal.answers.map((answer) => (
            <li
              key={answer.label}
              className="border-line flex justify-between gap-4 border-b border-dashed text-xl"
            >
              <span>
                {TIER_INFO[answer.tier].emoji} {answer.label}
              </span>
              <span className="text-muted">
                {TIER_INFO[answer.tier].label} · +{answer.points}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xl">
        {reveal.found_reliquia ? '¡Encontraste la Reliquia: ' : 'La Reliquia era: '}
        <strong className="text-accent-2">{reveal.reliquia}</strong>
        {reveal.found_reliquia ? '!' : ''}
      </p>
    </div>
  );
}
