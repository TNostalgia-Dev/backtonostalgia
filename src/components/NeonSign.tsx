// Letrero de neón de la cabecera: "BACK", una flecha hacia atrás con "TO" y
// "NOSTALGIA", todo perfilado y con los colores del tema para seguir a cada
// época. En escritorio la flecha va entre las palabras con "TO" debajo; en
// móvil la flecha sale de "BACK" y "TO" se pone delante de "NOSTALGIA" (index.css).
// Cada pieza parpadea sola al azar, y una letra puede fundirse hasta que el
// jugador la pulse tres veces (useNeonFlicker.ts).
import { ARROW_INDEX, BACK_START, NEON_PIECES, NOSTALGIA_START, TO_INDEX } from './neonFlicker';
import { useNeonFlicker, type NeonFlickerOptions } from './useNeonFlicker';

type Flicker = ReturnType<typeof useNeonFlicker>;

/** Flecha que apunta a la izquierda, con tres franjas de velocidad en la cola. */
function NeonArrow({ flicker }: { flicker: Flicker }) {
  return (
    <svg
      ref={flicker.pieceRef(ARROW_INDEX)}
      viewBox="0 0 64 16"
      focusable="false"
      className="neon-arrow neon-word text-accent-2"
    >
      <path d="M1 8 L13 1.5 L13 5 L41 5 L41 11 L13 11 L13 14.5 Z" />
      <path d="M44 5 L47 5 L51 11 L48 11 Z" />
      <path d="M50 5 L53 5 L57 11 L54 11 Z" />
      <path d="M56 5 L59 5 L63 11 L60 11 Z" />
    </svg>
  );
}

/** Las letras de una palabra, cada una en su <span>, desde el índice `start`. */
function Letters({ start, count, flicker }: { start: number; count: number; flicker: Flicker }) {
  return NEON_PIECES.slice(start, start + count).map((piece, offset) => {
    const index = start + offset;
    return (
      <span
        key={index}
        ref={flicker.pieceRef(index)}
        className={flicker.fused === index ? 'neon-letter is-fused' : 'neon-letter'}
        onClick={() => {
          flicker.onPieceClick(index);
        }}
      >
        {piece.label}
      </span>
    );
  });
}

/** Solo decoración: el nombre accesible lo pone el texto oculto que lo acompaña. */
export function NeonSign(options: NeonFlickerOptions) {
  const flicker = useNeonFlicker(options);
  return (
    <span aria-hidden="true" className="neon-sign">
      <span className="neon-sign-row">
        <span className="neon-word neon-back text-accent-2">
          <Letters start={BACK_START} count={4} flicker={flicker} />
        </span>
        <NeonArrow flicker={flicker} />
      </span>
      <span className="neon-sign-row">
        <span ref={flicker.pieceRef(TO_INDEX)} className="neon-word neon-to text-accent">
          to
        </span>
        <span className="neon-word neon-nostalgia text-accent">
          <Letters start={NOSTALGIA_START} count={9} flicker={flicker} />
        </span>
      </span>
    </span>
  );
}
