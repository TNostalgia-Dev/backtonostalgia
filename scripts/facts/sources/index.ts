// Cascada de imágenes (spec year-facts, "Búsqueda de imagen en cascada";
// design.md, decisión 7): Wikidata, Commons y Openverse, en ese orden. Europeana
// no está: su API pide clave y no se han podido comprobar sus condiciones
// (pro.europeana.eu respondía 403 el 2026-12-06). Si no hay ninguna candidata
// válida, el hecho se queda sin imagen y se muestra con su ilustración.
import type { Fetcher } from '../http.ts';
import type { Fact, FactImage } from '../schema.ts';
import { commonsSource } from './commons.ts';
import { openverseSource } from './openverse.ts';
import type { ImageSource } from './types.ts';
import { wikidataSource } from './wikidata.ts';

export type { ImageSource } from './types.ts';

export interface Fetchers {
  wikimedia: Fetcher;
  openverse: Fetcher;
}

export function defaultSources({ wikimedia, openverse }: Fetchers): ImageSource[] {
  return [wikidataSource(wikimedia), commonsSource(wikimedia), openverseSource(openverse)];
}

/** true si la candidata está entre las rechazadas del hecho. */
export function isRejected(fact: Fact, candidate: FactImage): boolean {
  const rejected = fact.rejected_images ?? [];
  return rejected.includes(candidate.page_url) || rejected.includes(candidate.download_url);
}

/** Primera candidata válida y no rechazada de la cascada, o null. */
export async function findImage(
  fact: Fact,
  sources: readonly ImageSource[],
): Promise<FactImage | null> {
  for (const source of sources) {
    const candidate = await source.find(fact, (c) => isRejected(fact, c));
    if (candidate !== null) {
      return candidate;
    }
  }
  return null;
}
