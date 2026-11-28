import type { ReactNode } from 'react';

interface PageProps {
  title: string;
  /** Título de la pestaña; por defecto, el de la página. */
  documentTitle?: string;
  /** Oculta el título a la vista; sigue ahí para lectores de pantalla. */
  hideTitle?: boolean;
  children?: ReactNode;
}

/** Cabecera común de cada pantalla. React 19 coloca el <title> en el <head>. */
export function Page({ title, documentTitle = title, hideTitle = false, children }: PageProps) {
  return (
    <section className="flex flex-col gap-6">
      <title>{`${documentTitle} · Back to Nostalgia`}</title>
      <h1
        className={
          hideTitle
            ? 'sr-only'
            : 'font-display text-sun self-start pr-2 text-3xl leading-none font-black uppercase italic sm:text-5xl'
        }
      >
        {title}
      </h1>
      {children}
    </section>
  );
}
