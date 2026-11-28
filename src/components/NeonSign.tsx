// Letrero de neón de la cabecera: "BACK", una flecha hacia atrás con "TO" y
// "NOSTALGIA", todo perfilado y con los colores del tema para seguir a cada
// época. En escritorio la flecha va entre las palabras con "TO" debajo; en
// móvil la flecha sale de "BACK" y "TO" se pone delante de "NOSTALGIA" (index.css).

/** Flecha que apunta a la izquierda, con tres franjas de velocidad en la cola. */
function NeonArrow() {
  return (
    <svg viewBox="0 0 64 16" focusable="false" className="neon-arrow neon-word text-accent-2">
      <path d="M1 8 L13 1.5 L13 5 L41 5 L41 11 L13 11 L13 14.5 Z" />
      <path d="M44 5 L47 5 L51 11 L48 11 Z" />
      <path d="M50 5 L53 5 L57 11 L54 11 Z" />
      <path d="M56 5 L59 5 L63 11 L60 11 Z" />
    </svg>
  );
}

/** Solo decoración: el nombre accesible lo pone el enlace que lo envuelve. */
export function NeonSign() {
  return (
    <span aria-hidden="true" className="neon-sign">
      <span className="neon-sign-row">
        <span className="neon-word neon-back text-accent-2">Back</span>
        <NeonArrow />
      </span>
      <span className="neon-sign-row">
        <span className="neon-word neon-to text-accent">to</span>
        <span className="neon-word neon-nostalgia text-accent">Nostalgia</span>
      </span>
    </span>
  );
}
