// Logo en pixel art hecho para el proyecto (design.md, decisión 11). Usa los
// colores del tema activo.
import { LOGO_PIXELS, type PixelColor } from './logoPixels';

const FILLS: Record<PixelColor, string> = {
  face: 'var(--color-accent)',
  hands: 'var(--color-ink)',
  arrow: 'var(--color-accent-2)',
};

interface LogoProps {
  /** Muestra el nombre del juego junto al icono. */
  withName?: boolean;
  className?: string;
}

export function Logo({ withName = true, className = '' }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        viewBox="0 0 16 16"
        width="40"
        height="40"
        shapeRendering="crispEdges"
        role="img"
        aria-label="Back to Nostalgia"
        aria-hidden={withName || undefined}
      >
        {LOGO_PIXELS.map(({ x, y, color }) => (
          <rect
            key={`${String(x)}-${String(y)}`}
            x={x}
            y={y}
            width="1"
            height="1"
            fill={FILLS[color]}
          />
        ))}
      </svg>
      {withName && (
        <span className="font-display text-xs leading-tight uppercase sm:text-sm">
          Back to
          <br />
          Nostalgia
        </span>
      )}
    </span>
  );
}
