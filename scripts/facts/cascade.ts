// Rellena la imagen candidata de los hechos sin imagen (spec year-facts,
// "Búsqueda de imagen en cascada"). Los hechos ya revisados no se tocan: si se
// aprobaron con la ilustración, se quedan así.
import { isReviewed, type FactImage, type YearFile } from './schema.ts';
import { findImage, type ImageSource } from './sources/index.ts';

export type CascadeOutcome = FactImage['source'] | 'ilustracion';

export interface CascadeSummary {
  /** Hechos revisados por fuente de la candidata, o "ilustracion" si no hay ninguna. */
  bySource: Partial<Record<CascadeOutcome, number>>;
  /** Hechos que no se han mirado (ya tenían imagen o están revisados). */
  skipped: number;
}

export function emptySummary(): CascadeSummary {
  return { bySource: {}, skipped: 0 };
}

/** Busca imagen para los hechos sin imagen y sin revisar de un año. */
export async function fillYearImages(
  file: YearFile,
  sources: readonly ImageSource[],
  summary: CascadeSummary = emptySummary(),
): Promise<{ file: YearFile; summary: CascadeSummary; changed: boolean }> {
  let changed = false;
  const facts = [];
  for (const fact of file.facts) {
    if (fact.image !== null || isReviewed(fact)) {
      summary.skipped++;
      facts.push(fact);
      continue;
    }
    const candidate = await findImage(fact, sources);
    const outcome: CascadeOutcome = candidate === null ? 'ilustracion' : candidate.source;
    summary.bySource[outcome] = (summary.bySource[outcome] ?? 0) + 1;
    if (candidate !== null) {
      changed = true;
    }
    facts.push({ ...fact, image: candidate });
  }
  return { file: { ...file, facts }, summary, changed };
}

export function formatSummary(summary: CascadeSummary): string {
  const parts = Object.entries(summary.bySource).map(
    ([source, count]) => `${source}: ${String(count)}`,
  );
  return `${parts.length === 0 ? 'ningún hecho sin imagen' : parts.join(', ')} · ${String(summary.skipped)} sin mirar (con imagen o revisados)`;
}
