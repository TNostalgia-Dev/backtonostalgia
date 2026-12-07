import { describe, expect, it } from 'vitest';
import type { Fact, FactImage } from '../schema.ts';
import { categoryFiles, commonsFile, commonsSource } from './commons.ts';
import {
  COMMONS_VAN_GOGH,
  commonsImage,
  fakeFetcher,
  OPENVERSE_TEATRO,
  param,
  WIKIDATA_NO_IMAGE,
  WIKIDATA_VAN_GOGH,
} from './fixtures.ts';
import { findImage, isRejected, type ImageSource } from './index.ts';
import { openverseSource, toCandidate } from './openverse.ts';
import { entity, wikidataSource } from './wikidata.ts';

function fact(overrides: Partial<Fact> = {}): Fact {
  return {
    id: '1853-01',
    text: 'Nace el pintor Vincent van Gogh',
    category: 'arte',
    scope: 'internacional',
    more_info: 'https://es.wikipedia.org/wiki/Vincent_van_Gogh',
    image: null,
    ...overrides,
  };
}

const never = () => false;
const isEntity = (id: string) => param('ids', id);
const isFile = (title: string) => param('titles', title);

describe('wikidata', () => {
  it('lee el nombre, la imagen (P18) y la categoría de Commons (P373)', async () => {
    const fetcher = fakeFetcher([[isEntity('Q5582'), WIKIDATA_VAN_GOGH]]);
    expect(await entity(fetcher, 'Q5582')).toEqual({
      label: 'Vincent van Gogh',
      image: 'Self-portrait - Vincent van Gogh.jpg',
      category: 'Vincent van Gogh',
    });
  });

  it('la imagen del tema con CC BY-SA 4.0 queda como candidata con autor y página de origen', async () => {
    const fetcher = fakeFetcher([
      [isEntity('Q5582'), WIKIDATA_VAN_GOGH],
      [isFile('File:Self-portrait - Vincent van Gogh.jpg'), COMMONS_VAN_GOGH],
    ]);
    expect(await wikidataSource(fetcher).find(fact({ wikidata: 'Q5582' }), never)).toEqual({
      source: 'wikidata',
      page_url: 'https://commons.wikimedia.org/wiki/File:Self-portrait_-_Vincent_van_Gogh.jpg',
      download_url:
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Self-portrait_-_Vincent_van_Gogh.jpg/1280px-Self-portrait_-_Vincent_van_Gogh.jpg',
      author: 'Vincent van Gogh',
      license: 'CC BY-SA 4.0',
      license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
      alt: 'Self-portrait - Vincent van Gogh',
    });
  });

  it('sin id de Wikidata o sin imagen no propone nada', async () => {
    const fetcher = fakeFetcher([[isEntity('Q100'), WIKIDATA_NO_IMAGE]]);
    expect(await wikidataSource(fetcher).find(fact(), never)).toBeNull();
    expect(await wikidataSource(fetcher).find(fact({ wikidata: 'Q100' }), never)).toBeNull();
  });

  it('salta una candidata rechazada', async () => {
    const fetcher = fakeFetcher([
      [isEntity('Q5582'), WIKIDATA_VAN_GOGH],
      [isFile('File:Self-portrait - Vincent van Gogh.jpg'), COMMONS_VAN_GOGH],
    ]);
    expect(await wikidataSource(fetcher).find(fact({ wikidata: 'Q5582' }), () => true)).toBeNull();
  });
});

describe('commons', () => {
  it('descarta una imagen con cláusula no comercial', async () => {
    const fetcher = fakeFetcher([
      [
        isFile('File:NC.jpg'),
        commonsImage('File:NC.jpg', { License: 'cc-by-nc-2.0', Artist: 'Autora' }),
      ],
    ]);
    expect(await commonsFile(fetcher, 'NC.jpg', 'commons')).toBeNull();
  });

  it('descarta una imagen CC BY sin autor', async () => {
    const fetcher = fakeFetcher([
      [isFile('File:A.jpg'), commonsImage('File:A.jpg', { License: 'cc-by-2.0' })],
    ]);
    expect(await commonsFile(fetcher, 'A.jpg', 'commons')).toBeNull();
  });

  it('acepta una imagen en dominio público sin autor y usa el nombre del fichero como texto alternativo', async () => {
    const fetcher = fakeFetcher([
      [
        isFile('File:Teatro_Real_1850.jpg'),
        commonsImage('File:Teatro_Real_1850.jpg', { License: 'pd' }),
      ],
    ]);
    const candidate = await commonsFile(fetcher, 'Teatro_Real_1850.jpg', 'commons');
    expect(candidate).toMatchObject({
      author: null,
      license: 'Dominio público',
      alt: 'Teatro Real 1850',
    });
  });

  it('descarta lo que no es una imagen', async () => {
    const fetcher = fakeFetcher([
      [
        isFile('File:Audio.ogg'),
        commonsImage('File:Audio.ogg', { License: 'pd' }, 'application/ogg'),
      ],
    ]);
    expect(await commonsFile(fetcher, 'Audio.ogg', 'commons')).toBeNull();
  });

  it('busca en la categoría del tema y después en los temas relacionados', async () => {
    const fetcher = fakeFetcher([
      [
        isEntity('Q100'),
        {
          entities: {
            Q100: { claims: { P373: [{ mainsnak: { datavalue: { value: 'Teatro' } } }] } },
          },
        },
      ],
      [
        param('cmtitle', 'Category:Teatro'),
        { query: { categorymembers: [{ title: 'File:NC.jpg' }] } },
      ],
      [
        isFile('File:NC.jpg'),
        commonsImage('File:NC.jpg', { License: 'cc-by-nc-2.0', Artist: 'A' }),
      ],
      [
        isEntity('Q200'),
        {
          entities: {
            Q200: { claims: { P18: [{ mainsnak: { datavalue: { value: 'Arquitecto.jpg' } } }] } },
          },
        },
      ],
      [isFile('File:Arquitecto.jpg'), commonsImage('File:Arquitecto.jpg', { License: 'cc0' })],
    ]);
    const candidate = await commonsSource(fetcher).find(
      fact({ wikidata: 'Q100', related: ['Q200'] }),
      never,
    );
    expect(candidate).toMatchObject({ source: 'commons', license: 'CC0 1.0' });
    expect(candidate?.page_url).toBe('https://commons.wikimedia.org/wiki/File:Arquitecto.jpg');
  });

  it('lista los ficheros de una categoría', async () => {
    const fetcher = fakeFetcher([
      [
        param('cmtitle', 'Category:X'),
        { query: { categorymembers: [{ title: 'File:a.jpg' }, { title: 'File:b.jpg' }] } },
      ],
    ]);
    expect(await categoryFiles(fetcher, 'X')).toEqual(['File:a.jpg', 'File:b.jpg']);
  });
});

describe('openverse', () => {
  it('busca por el nombre del tema, con las licencias admitidas, y salta las no válidas y las de Flickr', async () => {
    const fetcher = fakeFetcher([
      [isEntity('Q100'), WIKIDATA_NO_IMAGE],
      [(url) => url.host === 'api.openverse.org', OPENVERSE_TEATRO],
    ]);
    const candidate = await openverseSource(fetcher).find(fact({ wikidata: 'Q100' }), never);
    expect(candidate).toEqual({
      source: 'openverse',
      page_url: 'https://commons.wikimedia.org/w/index.php?curid=1234',
      download_url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Teatro_Real.jpg',
      author: 'Fotógrafo de prueba',
      license: 'CC BY-SA 4.0',
      license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
      alt: 'Teatro Real de Madrid',
    });
    const search = new URL(fetcher.calls.at(-1) ?? '');
    expect(search.searchParams.get('q')).toBe('Teatro de prueba');
    expect(search.searchParams.get('license')).toBe('by,by-sa,cc0,pdm');
  });

  it('sin Wikidata busca por el texto del hecho', async () => {
    const fetcher = fakeFetcher([[(url) => url.host === 'api.openverse.org', { results: [] }]]);
    expect(await openverseSource(fetcher).find(fact(), never)).toBeNull();
    expect(new URL(fetcher.calls[0] ?? '').searchParams.get('q')).toBe(
      'Nace el pintor Vincent van Gogh',
    );
  });

  it('descarta las imágenes alojadas en Flickr, que no se pueden descargar', () => {
    expect(
      toCandidate(
        {
          license: 'cc0',
          license_version: '1.0',
          url: 'https://live.staticflickr.com/1/1_b.jpg',
          foreign_landing_url: 'https://www.flickr.com/photos/x/1',
        },
        'a',
      ),
    ).toBeNull();
  });

  it('descarta resultados sin https o sin autor cuando hace falta', () => {
    expect(
      toCandidate(
        {
          license: 'by',
          license_version: '4.0',
          url: 'http://x/a.jpg',
          foreign_landing_url: 'https://x',
        },
        'a',
      ),
    ).toBeNull();
    expect(
      toCandidate(
        {
          license: 'by',
          license_version: '4.0',
          url: 'https://x/a.jpg',
          foreign_landing_url: 'https://x',
        },
        'a',
      ),
    ).toBeNull();
    expect(
      toCandidate(
        {
          license: 'pdm',
          license_version: null,
          url: 'https://x/a.jpg',
          foreign_landing_url: 'https://x',
          title: '',
        },
        'Tema',
      ),
    ).toMatchObject({ license: 'Dominio público', author: null, alt: 'Tema' });
  });
});

describe('findImage', () => {
  const image = (source: FactImage['source'], n: number): FactImage => ({
    source,
    page_url: `https://example.org/${String(n)}`,
    download_url: `https://example.org/${String(n)}.jpg`,
    author: 'A',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    alt: 'x',
  });
  const source = (
    name: FactImage['source'],
    result: FactImage | null,
    log: string[],
  ): ImageSource => ({
    name,
    find(_fact, skip) {
      log.push(name);
      return Promise.resolve(result === null || skip(result) ? null : result);
    },
  });

  it('prueba las fuentes en orden y se queda con la primera candidata', async () => {
    const log: string[] = [];
    const found = await findImage(fact(), [
      source('wikidata', null, log),
      source('commons', image('commons', 2), log),
      source('openverse', image('openverse', 3), log),
    ]);
    expect(found?.source).toBe('commons');
    expect(log).toEqual(['wikidata', 'commons']);
  });

  it('si ninguna fuente tiene imagen, el hecho se queda sin imagen', async () => {
    const log: string[] = [];
    expect(
      await findImage(fact(), [source('wikidata', null, log), source('openverse', null, log)]),
    ).toBeNull();
    expect(log).toEqual(['wikidata', 'openverse']);
  });

  it('salta las candidatas rechazadas en la revisión', async () => {
    const rejected = fact({ rejected_images: ['https://example.org/2'] });
    expect(isRejected(rejected, image('commons', 2))).toBe(true);
    const found = await findImage(rejected, [
      source('commons', image('commons', 2), []),
      source('openverse', image('openverse', 3), []),
    ]);
    expect(found?.source).toBe('openverse');
  });
});
