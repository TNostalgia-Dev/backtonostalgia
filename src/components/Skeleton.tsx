import type { ReactNode } from 'react';

/** Bloque de skeleton; el tamaño va en className (h-6 w-1/2…). */
export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`bg-accent/10 rounded-sm motion-safe:animate-pulse ${className}`} />;
}

/**
 * Espera de carga: anuncia «Cargando…» y oculta los bloques a los lectores de
 * pantalla. className sustituye la maquetación de los bloques (por defecto, en columna).
 */
export function LoadingStatus({
  children,
  className = 'flex flex-col gap-6',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <>
      <span role="status" className="sr-only">
        Cargando…
      </span>
      <div aria-hidden="true" className={className}>
        {children}
      </div>
    </>
  );
}
