// Wikidata (https://www.wikidata.org/w/api.php, wbgetentities). Sin clave.
// Mismas condiciones que Commons (Wikimedia User-Agent Policy, comprobado el
// 2026-12-06): User-Agent con nombre de cliente y, a ser posible, contacto, y
// peticiones de una en una. Paso 1 de la cascada: la imagen (P18) del tema.
import type { Fetcher } from '../http.ts';
import type { Fact } from '../schema.ts';
import { commonsFile } from './commons.ts';
import type { ImageSource, SkipCandidate } from './types.ts';

export const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';

export interface Entity {
  /** Nombre en español o, si no lo hay, en inglés. */
  label: string | null;
  /** Fichero de Commons de su imagen (P18). */
  image: string | null;
  /** Categoría de Commons (P373). */
  category: string | null;
}

interface Claim {
  mainsnak?: { datavalue?: { value?: unknown } };
}

interface EntitiesResponse {
  entities?: Record<
    string,
    {
      missing?: string;
      labels?: Record<string, { value: string } | undefined>;
      claims?: Record<string, Claim[] | undefined>;
    }
  >;
}

function firstString(claims: Claim[] | undefined): string | null {
  const value = claims?.[0]?.mainsnak?.datavalue?.value;
  return typeof value === 'string' ? value : null;
}

export async function entity(fetcher: Fetcher, id: string): Promise<Entity> {
  const query = new URLSearchParams({
    action: 'wbgetentities',
    ids: id,
    props: 'claims|labels',
    languages: 'es|en',
    format: 'json',
  });
  const data = (await fetcher.getJson(`${WIKIDATA_API}?${query.toString()}`)) as EntitiesResponse;
  const found = data.entities?.[id];
  if (found === undefined || found.missing !== undefined) {
    return { label: null, image: null, category: null };
  }
  return {
    label: found.labels?.es?.value ?? found.labels?.en?.value ?? null,
    image: firstString(found.claims?.P18),
    category: firstString(found.claims?.P373),
  };
}

export function wikidataSource(fetcher: Fetcher): ImageSource {
  return {
    name: 'wikidata',
    async find(fact: Fact, skip: SkipCandidate) {
      if (fact.wikidata === undefined) {
        return null;
      }
      const main = await entity(fetcher, fact.wikidata);
      if (main.image === null) {
        return null;
      }
      const candidate = await commonsFile(fetcher, main.image, 'wikidata');
      return candidate === null || skip(candidate) ? null : candidate;
    },
  };
}
