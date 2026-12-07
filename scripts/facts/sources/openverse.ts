// Openverse (https://api.openverse.org/v1/images/). Acceso anónimo, comprobado
// el 2026-12-06: límites de 100 peticiones por minuto y 1000 al día (cabeceras
// x-ratelimit-limit-anon_*). Sus condiciones de uso prohíben hacer scraping del
// catálogo y piden respetar los límites y comprobar por cuenta propia el
// derecho a usar cada imagen: aquí solo se hace una búsqueda por hecho sin
// imagen, se filtra por las licencias admitidas y la revisión confirma cada
// candidata. Paso 3 de la cascada. Las fotos alojadas en Flickr se descartan:
// Flickr rechaza (403) las descargas con el User-Agent del proyecto, así que
// content:facts:push no podría subirlas.
import type { Fetcher } from '../http.ts';
import { openverseLicense } from '../licenses.ts';
import { requiresAuthor, type Fact, type FactImage } from '../schema.ts';
import type { ImageSource, SkipCandidate } from './types.ts';
import { entity } from './wikidata.ts';

export const OPENVERSE_API = 'https://api.openverse.org/v1/images/';
/** Pausa entre peticiones para no pasar de 100 por minuto. */
export const OPENVERSE_DELAY_MS = 700;

interface OpenverseResult {
  title?: string | null;
  url?: string | null;
  foreign_landing_url?: string | null;
  creator?: string | null;
  license?: string;
  license_version?: string | null;
}

function isHttps(url: string | null | undefined): url is string {
  return typeof url === 'string' && url.startsWith('https://');
}

/** Servidores desde los que no se puede descargar la imagen. */
const BLOCKED_HOSTS = ['flickr.com', 'staticflickr.com'];

function isDownloadable(url: string): boolean {
  const host = new URL(url).hostname;
  return !BLOCKED_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
}

export function toCandidate(result: OpenverseResult, fallbackAlt: string): FactImage | null {
  const license = openverseLicense(result.license ?? '', result.license_version ?? null);
  if (
    license === null ||
    !isHttps(result.url) ||
    !isHttps(result.foreign_landing_url) ||
    !isDownloadable(result.url)
  ) {
    return null;
  }
  const author = result.creator?.trim() ?? '';
  const title = result.title?.trim() ?? '';
  if (requiresAuthor(license.license) && author === '') {
    return null;
  }
  return {
    source: 'openverse',
    page_url: result.foreign_landing_url,
    download_url: result.url,
    author: author === '' ? null : author,
    license: license.license,
    license_url: license.license_url,
    alt: (title === '' ? fallbackAlt : title).slice(0, 250).trim(),
  };
}

/** Texto de búsqueda: el nombre del tema en Wikidata o, si no hay, el texto del hecho. */
async function searchTerm(fetcher: Fetcher, fact: Fact): Promise<string> {
  if (fact.wikidata !== undefined) {
    const label = (await entity(fetcher, fact.wikidata)).label;
    if (label !== null) return label;
  }
  return fact.text;
}

export function openverseSource(fetcher: Fetcher): ImageSource {
  return {
    name: 'openverse',
    async find(fact: Fact, skip: SkipCandidate) {
      const term = await searchTerm(fetcher, fact);
      const query = new URLSearchParams({
        q: term,
        license: 'by,by-sa,cc0,pdm',
        mature: 'false',
        page_size: '10',
      });
      const data = (await fetcher.getJson(`${OPENVERSE_API}?${query.toString()}`)) as {
        results?: OpenverseResult[];
      };
      for (const result of data.results ?? []) {
        const candidate = toCandidate(result, term);
        if (candidate !== null && !skip(candidate)) {
          return candidate;
        }
      }
      return null;
    },
  };
}
