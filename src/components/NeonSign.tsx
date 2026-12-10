// Letrero de neón de la cabecera: "BACK", una flecha hacia atrás con "TO" y
// "NOSTALGIA", todo perfilado y con los colores del tema para seguir a cada
// época. Siempre en dos líneas: "BACK" con la flecha y debajo "TO NOSTALGIA".
// Al aparecer, las piezas se encienden en orden y, de vez en cuando, una sombra
// recorre la flecha de la cola a la punta (index.css).
// Cada pieza parpadea sola al azar, y una letra puede fundirse hasta que el
// jugador la pulse tres veces (useNeonFlicker.ts).
import type { CSSProperties } from 'react';
import { ARROW_INDEX, BACK_START, NEON_PIECES, NOSTALGIA_START, TO_INDEX } from './neonFlicker';
import { useNeonFlicker, type NeonFlickerOptions } from './useNeonFlicker';

type Flicker = ReturnType<typeof useNeonFlicker>;

/** Orden de encendido (--i) o de la sombra que recorre la flecha (--p), para index.css. */
const order = (name: '--i' | '--p', n: number) => ({ [name]: n }) as CSSProperties;

/** Flecha que apunta a la izquierda, con tres franjas de velocidad en la cola. */
function NeonArrow({ flicker }: { flicker: Flicker }) {
  return (
    <svg
      ref={flicker.pieceRef(ARROW_INDEX)}
      viewBox="0 0 64 16"
      focusable="false"
      className="neon-arrow neon-word text-accent-2"
      style={order('--i', ARROW_INDEX)}
    >
      <path style={order('--p', 1)} d="M1 8 L13 1.5 L13 5 L41 5 L41 11 L13 11 L13 14.5 Z" />
      <path style={order('--p', 2)} d="M44 5 L47 5 L51 11 L48 11 Z" />
      <path style={order('--p', 3)} d="M50 5 L53 5 L57 11 L54 11 Z" />
      <path style={order('--p', 4)} d="M56 5 L59 5 L63 11 L60 11 Z" />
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
        style={order('--i', index)}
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
        <span
          ref={flicker.pieceRef(TO_INDEX)}
          className="neon-word neon-to text-accent"
          style={order('--i', TO_INDEX)}
        >
          to
        </span>
        <span className="neon-word neon-nostalgia text-accent">
          <Letters start={NOSTALGIA_START} count={9} flicker={flicker} />
        </span>
      </span>
    </span>
  );
}
