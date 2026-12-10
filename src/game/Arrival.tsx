// Llegada al final del viaje (spec time-travel-results): tras el último salto,
// el año de destino y los años retrocedidos; se desvanece y pasa a
// Resultados. Con movimiento reducido pasa directamente.
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ARRIVAL_PAUSE_MS, prefersReducedMotion } from './travel';

/** La salida, más corta que la entrada, cabe al final de la pausa. */
const FADE_OUT_MS = 250;

interface ArrivalProps {
  year: number;
  yearsBack: number;
  onDone: () => void;
}

export function Arrival({ year, yearsBack, onDone }: ArrivalProps) {
  const [leaving, setLeaving] = useState(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (prefersReducedMotion()) {
      onDoneRef.current();
      return;
    }
    const fade = window.setTimeout(() => {
      setLeaving(true);
    }, ARRIVAL_PAUSE_MS - FADE_OUT_MS);
    const done = window.setTimeout(() => {
      onDoneRef.current();
    }, ARRIVAL_PAUSE_MS);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(done);
    };
  }, []);

  return (
    <motion.div
      className="flex flex-1 flex-col items-center justify-center gap-4 text-center"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={leaving ? { opacity: 0, scale: 1 } : { opacity: 1, scale: 1 }}
      transition={
        leaving
          ? { duration: FADE_OUT_MS / 1000, ease: 'easeIn' }
          : { duration: 0.6, ease: [0.16, 1, 0.3, 1] }
      }
    >
      <p className="font-display text-accent-2 neon-text text-7xl leading-none font-black italic tabular-nums sm:text-9xl">
        {year}
      </p>
      <p role="status" className="text-ink text-2xl">
        Has retrocedido {yearsBack} {yearsBack === 1 ? 'año' : 'años'}
      </p>
    </motion.div>
  );
}
