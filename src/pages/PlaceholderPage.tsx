import { Page } from '../components/Page';

interface PlaceholderPageProps {
  title: string;
}

/** Pantalla provisional hasta que se implemente (grupos 6 a 11 de tasks.md). */
export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <Page title={title}>
      <p className="text-muted">Esta pantalla todavía está en construcción.</p>
    </Page>
  );
}
