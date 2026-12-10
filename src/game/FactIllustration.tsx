// Ilustración de un hecho sin imagen o cuya imagen no carga (design.md,
// decisión 10): un SVG en línea por categoría. Los colores son las clases de
// Tailwind del tema (fill-accent, stroke-ink...), que siguen a [data-era], así
// que la misma ilustración sirve para todas las épocas. No carga nada externo.
import type { ReactNode } from 'react';
import { CATEGORY_LABEL } from './factCategory';
import type { FactCategory } from './types';

const STROKE = 'stroke-ink fill-none';

const MOTIFS: Record<FactCategory, ReactNode> = {
  ciencia: (
    <g strokeWidth={3}>
      <ellipse cx={80} cy={45} rx={34} ry={12} className={STROKE} />
      <ellipse cx={80} cy={45} rx={34} ry={12} className={STROKE} transform="rotate(60 80 45)" />
      <ellipse cx={80} cy={45} rx={34} ry={12} className={STROKE} transform="rotate(-60 80 45)" />
      <circle cx={80} cy={45} r={6} className="fill-accent" />
    </g>
  ),
  tecnologia: (
    <g strokeWidth={3}>
      <path d="M80 14a20 20 0 0 1 12 36v8H68v-8a20 20 0 0 1 12-36Z" className={STROKE} />
      <path d="M70 64h20M72 70h16" className={STROKE} />
      <path d="M80 30v14M74 38h12" className="stroke-accent fill-none" />
      <path d="M46 24l-8-5M114 24l8-5M42 44h-9M118 44h9" className="stroke-accent-2 fill-none" />
    </g>
  ),
  arte: (
    <g strokeWidth={3}>
      <path
        d="M80 16c-22 0-38 13-38 29s12 26 24 26c7 0 8-5 6-9s0-8 6-8h10c12 0 20-6 20-15 0-13-12-23-28-23Z"
        className={STROKE}
      />
      <circle cx={62} cy={36} r={5} className="fill-accent" />
      <circle cx={78} cy={28} r={5} className="fill-accent-2" />
      <circle cx={96} cy={32} r={5} className="fill-volt" />
      <path d="M118 18l-20 34" className="stroke-accent fill-none" strokeLinecap="round" />
    </g>
  ),
  musica: (
    <g strokeWidth={3}>
      <path d="M66 62V24l40-8v38" className={STROKE} />
      <path d="M66 32l40-8" className={STROKE} />
      <ellipse cx={58} cy={62} rx={9} ry={7} className="fill-accent" />
      <ellipse cx={98} cy={54} rx={9} ry={7} className="fill-accent" />
    </g>
  ),
  cine: (
    <g strokeWidth={3}>
      <rect x={44} y={34} width={60} height={36} rx={3} className={STROKE} />
      <path d="M44 34l58-16 3 10" className={STROKE} />
      <path d="M58 30l6 6M74 26l6 6M90 22l6 6" className="stroke-accent fill-none" />
      <path d="M104 46l14-8v28l-14-8" className="stroke-accent-2 fill-none" />
    </g>
  ),
  deporte: (
    <g strokeWidth={3}>
      <circle cx={80} cy={42} r={24} className={STROKE} />
      <path d="M80 30l11 8-4 13H73l-4-13Z" className="fill-accent stroke-ink" />
      <path d="M80 18v12M91 38l12-5M87 51l7 11M73 51l-7 11M69 38l-12-5" className={STROKE} />
    </g>
  ),
  vida: (
    <g strokeWidth={3}>
      <path d="M48 44l32-24 32 24" className={STROKE} />
      <path d="M54 40v30h52V40" className={STROKE} />
      <rect x={72} y={50} width={16} height={20} className="fill-accent" />
      <path d="M96 20v10" className="stroke-accent-2 fill-none" />
    </g>
  ),
};

export function FactIllustration({
  category,
  className,
}: {
  category: FactCategory;
  className?: string;
}) {
  return (
    <svg
      role="img"
      aria-label={`Ilustración: ${CATEGORY_LABEL[category]}`}
      viewBox="0 0 160 90"
      className={className}
      strokeLinejoin="round"
    >
      <rect width={160} height={90} className="fill-surface" />
      <path d="M0 78h160M0 84h160" className="stroke-line fill-none" strokeWidth={2} />
      {MOTIFS[category]}
    </svg>
  );
}
