import type { ReactNode } from 'react';

interface CrtFrameProps {
  children: ReactNode;
  className?: string;
}

/** Panel de neón con líneas de barrido (decorativo). */
export function CrtFrame({ children, className = '' }: CrtFrameProps) {
  return <div className={`crt rounded-md p-5 sm:p-8 ${className}`}>{children}</div>;
}
