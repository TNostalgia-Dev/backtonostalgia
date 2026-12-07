// Acciones de la hoja de revisión (spec year-facts, "Hoja de revisión por
// tanda"; design.md, decisión 8). Cada acción lee el fichero del año, lo
// cambia y lo vuelve a escribir.
import { readYear, writeYear } from './load.ts';
import { reviewHash, type Fact } from './schema.ts';

export type ReviewAction =
  | { action: 'approve'; year: number; id: string }
  | { action: 'reject-image'; year: number; id: string }
  | { action: 'reject-fact'; year: number; id: string }
  | { action: 'alt'; year: number; id: string; alt: string };

export class ReviewFailure extends Error {
  override name = 'ReviewFailure';
}

/** Valida el cuerpo de una petición de la hoja. */
export function parseAction(body: unknown): ReviewAction {
  if (typeof body !== 'object' || body === null) {
    throw new ReviewFailure('Petición no válida');
  }
  const { action, year, id, alt } = body as Record<string, unknown>;
  if (typeof year !== 'number' || !Number.isInteger(year) || typeof id !== 'string') {
    throw new ReviewFailure('Faltan el año o el id del hecho');
  }
  switch (action) {
    case 'approve':
    case 'reject-image':
    case 'reject-fact':
      return { action, year, id };
    case 'alt':
      if (typeof alt !== 'string' || alt.trim() === '') {
        throw new ReviewFailure('El texto alternativo no puede estar vacío');
      }
      return { action, year, id, alt: alt.trim() };
    default:
      throw new ReviewFailure(`Acción desconocida: ${String(action)}`);
  }
}

function change(fact: Fact, action: ReviewAction): Fact | null {
  switch (action.action) {
    case 'approve':
      return { ...fact, reviewed: reviewHash(fact) };
    case 'reject-image': {
      if (fact.image === null) {
        throw new ReviewFailure(`${fact.id} no tiene imagen`);
      }
      const rejected = new Set(fact.rejected_images ?? []);
      rejected.add(fact.image.page_url);
      return { ...fact, image: null, rejected_images: [...rejected], reviewed: null };
    }
    case 'reject-fact':
      return null;
    case 'alt':
      if (fact.image === null) {
        throw new ReviewFailure(`${fact.id} no tiene imagen`);
      }
      // El texto alternativo es parte de la imagen: cambiarlo deja el hecho pendiente.
      return { ...fact, image: { ...fact.image, alt: action.alt } };
  }
}

/** Aplica una acción y devuelve el hecho resultante (null si se ha borrado). */
export async function applyAction(dir: string, action: ReviewAction): Promise<Fact | null> {
  const file = await readYear(dir, action.year);
  const index = file.facts.findIndex((fact) => fact.id === action.id);
  const current = file.facts[index];
  if (current === undefined) {
    throw new ReviewFailure(`No existe el hecho ${action.id} en ${String(action.year)}`);
  }
  const next = change(current, action);
  const facts = [...file.facts];
  if (next === null) {
    facts.splice(index, 1);
  } else {
    facts[index] = next;
  }
  await writeYear(dir, { ...file, facts });
  return next;
}
