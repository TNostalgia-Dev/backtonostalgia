import type { ReactNode } from 'react';

interface PageProps {
  title: string;
  /** Título de la pestaña; por defecto, el de la página. */
  documentTitle?: string;
  children?: ReactNode;
}

/** Cabecera común de cada pantalla. React 19 coloca el <title> en el <head>. */
export function Page({ title, documentTitle = title, children }: PageProps) {
  return (
    <section className="flex flex-col gap-6">
      <title>{`${documentTitle} · Back to Nostalgia`}</title>
      <h1 className="font-display text-accent text-lg leading-snug uppercase sm:text-2xl">
        {title}
      </h1>
      {children}
    </section>
  );
}
