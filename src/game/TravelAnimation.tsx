// Animación del viaje (spec time-travel-results): el contador de años baja
// desde el año del reto hasta el de destino y después pasa a la pantalla
// final. Con prefers-reduced-motion no hay animación.
import { useEffect, useRef, useState } from 'react';
import { travelInTime } from '../domain/yearTravel';
import { useAudio } from '../audio/audioContext';
import { Button } from '../components/Button';
import { ARRIVAL_PAUSE_MS, easeOutCubic, prefersReducedMotion, travelDuration } from './travel';

interface TravelAnimationProps {
  fromYear: number;
  points: number;
  onDone: () => void;
}

export function TravelAnimation({ fromYear, points, onDone }: TravelAnimationProps) {
  const target = travelInTime(fromYear, points).year;
  const [year, setYear] = useState(fromYear);
  const { playEffect } = useAudio();
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (prefersReducedMotion()) {
      onDoneRef.current();
      return;
    }
    playEffect('travel');
    const duration = travelDuration(fromYear - target);
    let frame = 0;
    let pause = 0;
    let start: number | null = null;

    const step = (time: number) => {
      start ??= time;
      const progress = Math.min(1, (time - start) / duration);
      setYear(Math.round(fromYear - easeOutCubic(progress) * (fromYear - target)));
      if (progress < 1) {
        frame = window.requestAnimationFrame(step);
      } else {
        pause = window.setTimeout(() => {
          onDoneRef.current();
        }, ARRIVAL_PAUSE_MS);
      }
    };
    frame = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(pause);
    };
  }, [fromYear, target, playEffect]);

  return (
    <div className="flex flex-col items-center gap-6 py-10 text-center">
      <p className="font-display text-muted text-sm font-semibold tracking-widest uppercase">
        Viajando en el tiempo…
      </p>
      <p
        aria-hidden="true"
        data-testid="travel-year"
        className="font-display text-accent neon-text text-7xl font-black italic tabular-nums sm:text-9xl"
      >
        {year}
      </p>
      <p className="sr-only" role="status">
        Viajando a {target}
      </p>
      <Button variant="secondary" onClick={() => onDoneRef.current()}>
        Saltar
      </Button>
    </div>
  );
}
