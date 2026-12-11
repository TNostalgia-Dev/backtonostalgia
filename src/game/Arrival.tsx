// Llegada al final del viaje (spec time-travel-results): tras el último salto,
// el año de destino y los años retrocedidos; tras una pausa pasa a Resultados,
// que se monta alrededor del año sin moverlo (ArrivalStage). Con movimiento
// reducido pasa directamente.
import { useEffect, useRef } from 'react';
import { ArrivalStage } from './ArrivalStage';
import { ARRIVAL_PAUSE_MS, prefersReducedMotion } from './travel';

interface ArrivalProps {
  year: number;
  yearsBack: number;
  onDone: () => void;
}

export function Arrival({ year, yearsBack, onDone }: ArrivalProps) {
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (prefersReducedMotion()) {
      onDoneRef.current();
      return;
    }
    const done = window.setTimeout(() => {
      onDoneRef.current();
    }, ARRIVAL_PAUSE_MS);
    return () => {
      window.clearTimeout(done);
    };
  }, []);

  return <ArrivalStage year={year} yearsBack={yearsBack} enter />;
}
