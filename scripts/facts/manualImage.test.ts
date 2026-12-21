import { describe, expect, it } from 'vitest';
import {
  articleImages,
  candidates,
  ManualImageFailure,
  SearchBusy,
  searchCommons,
  setFactImage,
} from './manualImage.ts';
import { reviewHash, isReviewed, type Fact, type FactImage, type YearFile } from './schema.ts';
import { commonsImage, fakeFetcher, param } from './sources/fixtures.ts';

const FREE = commonsImage('File:AVE 1992.jpg', {
  License: 'cc-by-sa-4.0',
  LicenseShortName: 'CC BY-SA 4.0',
  Artist: 'Fotógrafa',
  ImageDescription: 'Tren AVE en 1992',
});
const NON_COMMERCIAL = commonsImage('File:Otro.jpg', {
  License: 'cc-by-nc-2.0',
  LicenseShortName: 'CC BY-NC 2.0',
  Artist: 'Alguien',
});

describe('searchCommons', () => {
  it('busca solo ficheros bitmap y devuelve sus títulos', async () => {
    const fetcher = fakeFetcher([
      [
        param('list', 'search'),
        { query: { search: [{ title: 'File:AVE 1992.jpg' }, { title: 'File:Otro.jpg' }] } },
      ],
    ]);
    expect(await searchCommons(fetcher, 'AVE 1992', 10)).toEqual([
      'File:AVE 1992.jpg',
      'File:Otro.jpg',
    ]);
    expect(new URL(fetcher.calls[0] ?? '').searchParams.get('srsearch')).toBe(
      'AVE 1992 filetype:bitmap',
    );
  });
});

describe('searchCommons con error', () => {
  it('distingue "Commons ocupado" de los demás errores', async () => {
    const busy = fakeFetcher([
      [param('list', 'search'), { error: { code: 'cirrussearch-too-busy-error', info: 'busy' } }],
    ]);
    await expect(searchCommons(busy, 'x', 5)).rejects.toBeInstanceOf(SearchBusy);
    const other = fakeFetcher([[param('list', 'search'), { error: { code: 'badvalue' } }]]);
    await expect(searchCommons(other, 'x', 5)).rejects.toThrow(/badvalue/);
  });
});

describe('articleImages', () => {
  it('devuelve las imágenes del artículo sin los SVG y con el prefijo File:', async () => {
    const fetcher = fakeFetcher([
      [
        param('prop', 'images'),
        {
          query: {
            pages: [
              {
                images: [
                  { title: 'Archivo:Super Famicom.jpg' },
                  { title: 'Archivo:Flag of Japan.svg' },
                  { title: 'Archivo:Mando.png' },
                ],
              },
            ],
          },
        },
      ],
    ]);
    expect(await articleImages(fetcher, 'es', 'Super Nintendo', 10)).toEqual([
      'File:Super Famicom.jpg',
      'File:Mando.png',
    ]);
    expect(fetcher.calls[0]).toContain('https://es.wikipedia.org/w/api.php?');
  });

  it('falla si el artículo no existe', async () => {
    const fetcher = fakeFetcher([
      [param('prop', 'images'), { query: { pages: [{ missing: true }] } }],
    ]);
    await expect(articleImages(fetcher, 'es', 'No existe', 10)).rejects.toThrow(
      /No existe el artículo/,
    );
  });
});

describe('candidates', () => {
  it('descarta las imágenes de licencia no válida y marca las demás como manuales', async () => {
    const fetcher = fakeFetcher([
      [param('titles', 'File:AVE 1992.jpg'), FREE],
      [param('titles', 'File:Otro.jpg'), NON_COMMERCIAL],
    ]);
    const found = await candidates(fetcher, ['File:AVE 1992.jpg', 'File:Otro.jpg']);
    expect(found.map((c) => [c.file, c.image.source, c.image.license])).toEqual([
      ['File:AVE 1992.jpg', 'manual', 'CC BY-SA 4.0'],
    ]);
  });
});

describe('setFactImage', () => {
  const old: FactImage = {
    source: 'wikidata',
    page_url: 'https://commons.wikimedia.org/wiki/File:Avant.jpg',
    download_url: 'https://upload.wikimedia.org/a/Avant.jpg',
    author: 'Autor',
    license: 'CC BY-SA 3.0',
    license_url: 'https://creativecommons.org/licenses/by-sa/3.0/',
    alt: 'Tren Avant',
  };
  const chosen: FactImage = {
    ...old,
    source: 'manual',
    page_url: 'https://commons.wikimedia.org/wiki/File:AVE_1992.jpg',
    alt: 'Tren AVE en 1992',
  };
  const base: Fact = {
    id: '1992-02',
    text: 'Empieza a funcionar el AVE entre Madrid y Sevilla.',
    category: 'tecnologia',
    scope: 'espana',
    more_info: 'https://es.wikipedia.org/wiki/AVE',
    image: old,
  };
  const file = (fact: Fact): YearFile => ({ year: 1992, facts: [fact] });

  it('cambia la imagen, rechaza la anterior y deja el hecho pendiente', () => {
    const next = setFactImage(file({ ...base, reviewed: reviewHash(base) }), '1992-02', chosen);
    const fact = next.facts[0];
    expect(fact?.image).toEqual(chosen);
    expect(fact?.rejected_images).toEqual([old.page_url]);
    expect(fact && isReviewed(fact)).toBe(false);
  });

  it('pone la ilustración con null', () => {
    const fact = setFactImage(file(base), '1992-02', null).facts[0];
    expect(fact?.image).toBeNull();
    expect(fact?.rejected_images).toEqual([old.page_url]);
  });

  it('saca de las rechazadas una imagen que se vuelve a elegir', () => {
    const fact = setFactImage(
      file({ ...base, image: null, rejected_images: [old.page_url] }),
      '1992-02',
      old,
    ).facts[0];
    expect(fact?.rejected_images).toBeUndefined();
  });

  it('falla si el hecho no existe', () => {
    expect(() => setFactImage(file(base), '1992-09', chosen)).toThrow(ManualImageFailure);
  });
});
