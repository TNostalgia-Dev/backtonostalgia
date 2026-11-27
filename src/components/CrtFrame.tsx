import type { ReactNode } from 'react';

interface CrtFrameProps {
  children: ReactNode;
  className?: string;
}

/** Pantalla con borde grueso, líneas de barrido y viñeta (decorativo). */
export function CrtFrame({ children, className = '' }: CrtFrameProps) {
  return (
    <div
      className={`crt border-line bg-surface pixel-shadow overflow-hidden rounded-lg border-4 p-5 sm:p-8 ${className}`}
    >
      {children}
    </div>
  );
}
