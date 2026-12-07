// Respuestas grabadas (y recortadas) de las APIs de imágenes, el 2026-12-06,
// para probar las fuentes sin red.
import type { Fetcher } from '../http.ts';

export const WIKIDATA_VAN_GOGH = {
  entities: {
    Q5582: {
      labels: { es: { language: 'es', value: 'Vincent van Gogh' } },
      claims: {
        P18: [
          {
            mainsnak: {
              datavalue: { value: 'Self-portrait - Vincent van Gogh.jpg', type: 'string' },
            },
          },
        ],
        P373: [{ mainsnak: { datavalue: { value: 'Vincent van Gogh', type: 'string' } } }],
      },
    },
  },
};

export const WIKIDATA_NO_IMAGE = {
  entities: {
    Q100: { labels: { es: { language: 'es', value: 'Teatro de prueba' } }, claims: {} },
  },
};

export function commonsImage(
  title: string,
  ext: Record<string, string>,
  mime = 'image/jpeg',
): { query: { pages: unknown[] } } {
  const file = title.replace(/^File:/, '').replace(/ /g, '_');
  return {
    query: {
      pages: [
        {
          title,
          imageinfo: [
            {
              mime,
              url: `https://upload.wikimedia.org/wikipedia/commons/d/d1/${file}?utm_source=commons.wikimedia.org&utm_content=original`,
              thumburl: `https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/${file}/1280px-${file}?utm_source=commons.wikimedia.org&utm_content=thumbnail`,
              descriptionurl: `https://commons.wikimedia.org/wiki/${title.replace(/ /g, '_')}`,
              extmetadata: Object.fromEntries(
                Object.entries(ext).map(([k, v]) => [k, { value: v }]),
              ),
            },
          ],
        },
      ],
    },
  };
}

export const COMMONS_VAN_GOGH = commonsImage('File:Self-portrait - Vincent van Gogh.jpg', {
  ObjectName:
    '<div class="fn">\n<div style="font-weight:bold;display:inline-block;"><div style="display:inline-block" dir="ltr" lang="en"><i>Self portrait by Vincent van Gogh</i></div></div><div style="display: none;">label QS:Lnds,"Sülvstporträt"</div></div>',
  Artist:
    '<bdi><a href="https://en.wikipedia.org/wiki/en:Vincent_van_Gogh" class="extiw" title="w:en:Vincent van Gogh"><span title="Dutch painter (1853–1890)">Vincent van Gogh</span></a></bdi>',
  ImageDescription: 'Self-portrait - Vincent van Gogh',
  LicenseShortName: 'CC BY-SA 4.0',
  License: 'cc-by-sa-4.0',
});

export const OPENVERSE_TEATRO = {
  result_count: 240,
  results: [
    {
      title: 'Foto con licencia no comercial',
      foreign_landing_url: 'https://www.flickr.com/photos/ejemplo/1',
      url: 'https://live.staticflickr.com/1/1_b.jpg',
      creator: 'alguien',
      license: 'by-nc',
      license_version: '2.0',
    },
    {
      title: 'Salón con los retratos de los Reyes. Teatro Real. Madrid.',
      foreign_landing_url: 'https://www.flickr.com/photos/72723202@N00/1814280860',
      url: 'https://live.staticflickr.com/2073/1814280860_8a9f5bb7b2_b.jpg',
      creator: 'losmininos',
      license: 'by-sa',
      license_version: '2.0',
      license_url: 'https://creativecommons.org/licenses/by-sa/2.0/',
    },
    {
      title: 'Teatro Real de Madrid',
      foreign_landing_url: 'https://commons.wikimedia.org/w/index.php?curid=1234',
      url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Teatro_Real.jpg',
      creator: 'Fotógrafo de prueba',
      license: 'by-sa',
      license_version: '4.0',
    },
  ],
};

/** Fetcher falso: devuelve la primera respuesta cuya clave aparece en la URL. */
export function fakeFetcher(
  routes: [match: (url: URL) => boolean, response: unknown][],
): Fetcher & {
  calls: string[];
} {
  const calls: string[] = [];
  return {
    calls,
    getJson(url) {
      calls.push(url);
      const parsed = new URL(url);
      const route = routes.find(([match]) => match(parsed));
      return Promise.resolve(route === undefined ? {} : route[1]);
    },
  };
}

export const param = (name: string, value: string) => (url: URL) =>
  url.searchParams.get(name) === value;
