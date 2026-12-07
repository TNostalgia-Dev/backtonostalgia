// Wikimedia Commons (https://commons.wikimedia.org/w/api.php). Sin clave.
// Condiciones (Wikimedia User-Agent Policy, comprobado el 2026-12-06): el
// User-Agent debe identificar al cliente y conviene que incluya un contacto
// ("<cliente>/<versión> (<contacto>)"); sin él, Wikimedia puede bloquear las
// peticiones. Las peticiones van de una en una (http.ts). Cada fichero conserva
// su propia licencia, que se lee de extmetadata y se normaliza en licenses.ts.
import type { Fetcher } from '../http.ts';
import { commonsLicense, stripHtml } from '../licenses.ts';
import { requiresAuthor, type Fact, type FactImage } from '../schema.ts';
import type { ImageSource, SkipCandidate } from './types.ts';
import { entity } from './wikidata.ts';

export const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const MAX_ALT = 250;
/** Ficheros que se miran de cada categoría. */
const CATEGORY_LIMIT = 10;

interface ImageInfo {
  url?: string;
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  extmetadata?: Record<string, { value?: unknown } | undefined>;
}

interface QueryResponse {
  query?: {
    pages?: { title?: string; missing?: boolean; imageinfo?: ImageInfo[] }[];
    categorymembers?: { title: string }[];
  };
}

export function apiUrl(params: Record<string, string>): string {
  const query = new URLSearchParams({ ...params, format: 'json', formatversion: '2' });
  return `${COMMONS_API}?${query.toString()}`;
}

function withoutQuery(url: string): string {
  const parsed = new URL(url);
  parsed.search = '';
  return parsed.toString();
}

function meta(info: ImageInfo, key: string): string {
  const value = info.extmetadata?.[key]?.value;
  return typeof value === 'string' ? value : '';
}

function fileLabel(title: string): string {
  return title
    .replace(/^File:/, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/_/g, ' ');
}

/** Candidata a partir de un fichero de Commons, o null si su licencia no vale. */
export async function commonsFile(
  fetcher: Fetcher,
  fileName: string,
  source: FactImage['source'],
): Promise<FactImage | null> {
  const title = fileName.startsWith('File:') ? fileName : `File:${fileName}`;
  const data = (await fetcher.getJson(
    apiUrl({
      action: 'query',
      titles: title,
      prop: 'imageinfo',
      iiprop: 'url|extmetadata|mime',
      iiurlwidth: '1280',
      iiextmetadatafilter: 'LicenseShortName|License|NonFree|Artist|ImageDescription|ObjectName',
    }),
  )) as QueryResponse;
  const page = data.query?.pages?.[0];
  const info = page?.imageinfo?.[0];
  if (page === undefined || page.missing === true || info === undefined) {
    return null;
  }
  if (info.mime?.startsWith('image/') !== true || info.descriptionurl === undefined) {
    return null;
  }
  const license = commonsLicense({
    License: meta(info, 'License'),
    LicenseShortName: meta(info, 'LicenseShortName'),
    NonFree: meta(info, 'NonFree'),
  });
  if (license === null) {
    return null;
  }
  const author = stripHtml(meta(info, 'Artist'));
  if (requiresAuthor(license.license) && author === '') {
    return null;
  }
  const download = info.thumburl ?? info.url;
  if (download === undefined) {
    return null;
  }
  const alt =
    stripHtml(meta(info, 'ImageDescription')) ||
    stripHtml(meta(info, 'ObjectName')) ||
    fileLabel(page.title ?? title);
  return {
    source,
    page_url: info.descriptionurl,
    download_url: withoutQuery(download),
    author: author === '' ? null : author,
    license: license.license,
    license_url: license.license_url,
    alt: alt.slice(0, MAX_ALT).trim(),
  };
}

/** Primeros ficheros de una categoría de Commons. */
export async function categoryFiles(fetcher: Fetcher, category: string): Promise<string[]> {
  const data = (await fetcher.getJson(
    apiUrl({
      action: 'query',
      list: 'categorymembers',
      cmtitle: `Category:${category}`,
      cmtype: 'file',
      cmlimit: String(CATEGORY_LIMIT),
    }),
  )) as QueryResponse;
  return (data.query?.categorymembers ?? []).map((member) => member.title);
}

async function firstInCategory(
  fetcher: Fetcher,
  category: string,
  skip: SkipCandidate,
): Promise<FactImage | null> {
  for (const file of await categoryFiles(fetcher, category)) {
    const candidate = await commonsFile(fetcher, file, 'commons');
    if (candidate !== null && !skip(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Paso 2 de la cascada: la categoría de Commons del tema y, después, la imagen
 * y la categoría de cada tema relacionado.
 */
export function commonsSource(fetcher: Fetcher): ImageSource {
  return {
    name: 'commons',
    async find(fact: Fact, skip: SkipCandidate) {
      if (fact.wikidata !== undefined) {
        const main = await entity(fetcher, fact.wikidata);
        if (main.category !== null) {
          const found = await firstInCategory(fetcher, main.category, skip);
          if (found !== null) return found;
        }
      }
      for (const id of fact.related ?? []) {
        const related = await entity(fetcher, id);
        if (related.image !== null) {
          const candidate = await commonsFile(fetcher, related.image, 'commons');
          if (candidate !== null && !skip(candidate)) return candidate;
        }
        if (related.category !== null) {
          const found = await firstInCategory(fetcher, related.category, skip);
          if (found !== null) return found;
        }
      }
      return null;
    },
  };
}
