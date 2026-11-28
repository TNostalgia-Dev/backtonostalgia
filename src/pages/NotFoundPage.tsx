import { ButtonLink } from '../components/Button';
import { Page } from '../components/Page';

export function NotFoundPage() {
  return (
    <Page title="Página no encontrada" documentTitle="404">
      <p
        className="font-display text-accent-2 neon-text text-7xl font-black italic"
        aria-hidden="true"
      >
        404
      </p>
      <p className="text-2xl">Esta página se ha perdido en el tiempo.</p>
      <ButtonLink to="/" variant="secondary" className="self-start">
        Volver al inicio
      </ButtonLink>
    </Page>
  );
}
