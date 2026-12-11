// Maquetación compartida de la llegada y la primera pantalla de resultados
// (design.md de resultados-vivos, decisión 2). Primero el año va en el centro,
// entre dos huecos iguales: como la cabecera flota en las dos rutas, queda en
// el mismo sitio al pasar de /jugar a /resultados. Al asentarse (settled), el
// hueco de arriba se recoge y el año sube con una animación de posición para
// dejar sitio en medio al hecho del año.
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;
/** Lo que tarda el año en subir al asentarse. */
export const SETTLE_MOVE_MS = 600;
const MOVE = { duration: SETTLE_MOVE_MS / 1000, ease: EASE };

interface ArrivalStageProps {
  year: number;
  yearsBack: number;
  /** Encima del año, pegado a él (el nombre de la época). */
  above?: ReactNode;
  /** Entre el año y lo de abajo, una vez asentada (el hecho del año). */
  middle?: ReactNode;
  /** Abajo (aviso del límite, "Compartir", cuenta atrás, "Tu partida"). */
  below?: ReactNode;
  /** El año entra con un fundido (la llegada); en resultados ya está ahí. */
  enter?: boolean;
  /** El año arriba y el hueco de en medio para middle. */
  settled?: boolean;
}

export function ArrivalStage({
  year,
  yearsBack,
  above,
  middle,
  below,
  enter = false,
  settled = false,
}: ArrivalStageProps) {
  return (
    <div className="flex h-[var(--app-h,100svh)] flex-col px-4 text-center sm:px-6">
      <div
        className={`flex flex-col items-center justify-end ${settled ? 'flex-none pt-16 pb-3 sm:pt-20' : 'flex-1 basis-0 pb-5'}`}
      >
        <motion.div layout="position" transition={{ layout: MOVE }}>
          {above}
        </motion.div>
      </div>
      <motion.div
        layout="position"
        className="flex flex-col items-center gap-4"
        initial={enter ? { opacity: 0, scale: 0.94 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: EASE, layout: MOVE }}
      >
        <p
          aria-label={`Has viajado a ${String(year)}`}
          className="font-display text-accent-2 neon-text text-7xl leading-none font-black italic tabular-nums sm:text-9xl"
        >
          {year}
        </p>
        <p role="status" className="text-ink text-2xl">
          {yearsBack === 0
            ? 'Te has quedado en el presente.'
            : `Has retrocedido ${String(yearsBack)} ${yearsBack === 1 ? 'año' : 'años'}`}
        </p>
      </motion.div>
      {settled && middle}
      <div
        className={`flex flex-col items-center gap-4 ${settled ? 'flex-none pt-5' : 'flex-1 basis-0 justify-start pt-8'}`}
      >
        {below}
      </div>
    </div>
  );
}
