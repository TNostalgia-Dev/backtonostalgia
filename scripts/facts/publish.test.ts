import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cachedPrepare,
  publishFacts,
  type FactsStore,
  type Prepare,
  type PublishedFact,
} from './publish.ts';
import { reviewHash, type Fact, type YearFile } from './schema.ts';

const IMAGE = {
  source: 'wikidata' as const,
  page_url: 'https://commons.wikimedia.org/wiki/File:A.jpg',
  download_url: 'https://upload.wikimedia.org/a.jpg',
  author: 'Autora',
  license: 'CC BY-SA 4.0',
  license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  alt: 'Foto',
};

function fact(id: string, overrides: Partial<Fact> = {}, review = true): Fact {
  const f: Fact = {
    id,
    text: `Hecho ${id}`,
    category: 'musica',
    scope: 'espana',
    more_info: `https://es.wikipedia.org/wiki/${id}`,
    image: IMAGE,
    ...overrides,
  };
  return review ? { ...f, reviewed: reviewHash(f) } : f;
}

/** Almacén en memoria con el bucket y la tabla. */
function memoryStore(): FactsStore & {
  bucket: Set<string>;
  table: Map<number, PublishedFact[]>;
  uploads: string[];
  credits: Map<number, string>;
} {
  const bucket = new Set<string>();
  const credits = new Map<number, string>();
  const table = new Map<number, PublishedFact[]>();
  const uploads: string[] = [];
  return {
    bucket,
    table,
    uploads,
    credits,
    listImages: (year) =>
      Promise.resolve([...bucket].filter((p) => p.startsWith(`${String(year)}/`))),
    uploadImage(p) {
      uploads.push(p);
      bucket.add(p);
      return Promise.resolve();
    },
    removeImages(paths) {
      paths.forEach((p) => bucket.delete(p));
      return Promise.resolve();
    },
    upsertYear(year, facts) {
      const before = table.get(year) ?? [];
      const changed = facts.filter(
        (f) => JSON.stringify(before.find((b) => b.id === f.id)) !== JSON.stringify(f),
      ).length;
      const deleted = before.filter((b) => !facts.some((f) => f.id === b.id)).length;
      table.set(year, facts);
      return Promise.resolve({ changed, deleted });
    },
    // Como content_image_credits: los hechos con imagen de la década, por año.
    imageCredits(decade) {
      const rows = [...table.entries()]
        .filter(([year]) => year >= decade && year <= decade + 9)
        .sort(([a], [b]) => a - b)
        .flatMap(([year, facts]) =>
          facts
            .filter((f) => f.image !== null)
            .map((f) => ({ year, text: f.text, author: f.image?.author ?? null })),
        );
      return Promise.resolve(rows);
    },
    readCredits: (decade) => Promise.resolve(credits.get(decade) ?? null),
    writeCredits(decade, json) {
      credits.set(decade, json);
      return Promise.resolve();
    },
  };
}

const fakePrepare: Prepare = (f) =>
  Promise.resolve({
    path: `${f.id.slice(0, 4)}/${f.id}-${f.image.download_url.length.toString(16).padStart(8, '0')}.webp`,
    width: 960,
    height: 640,
    data: () => Promise.resolve(Buffer.from('webp')),
  });

describe('publishFacts', () => {
  it('publica los hechos revisados con su imagen y lista los pendientes', async () => {
    const store = memoryStore();
    const year: YearFile = {
      year: 1955,
      facts: [fact('1955-01'), fact('1955-02', {}, false), fact('1955-03', { image: null })],
    };
    const summary = await publishFacts([year], store, fakePrepare);
    expect(summary).toMatchObject({
      years: 1,
      published: 2,
      pending: ['1955-02'],
      uploaded: 1,
      changed: 2,
    });
    expect(store.table.get(1955)?.map((f) => f.id)).toEqual(['1955-01', '1955-03']);
    expect(store.table.get(1955)?.[0]?.image).toEqual({
      path: '1955/1955-01-00000022.webp',
      width: 960,
      height: 640,
      alt: 'Foto',
      author: 'Autora',
      license: 'CC BY-SA 4.0',
      license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
      page_url: 'https://commons.wikimedia.org/wiki/File:A.jpg',
    });
    expect(store.table.get(1955)?.[1]?.image).toBeNull();
  });

  it('una segunda carga con el mismo contenido no sube ninguna imagen ni cambia nada', async () => {
    const store = memoryStore();
    const years = [{ year: 1955, facts: [fact('1955-01')] }];
    await publishFacts(years, store, fakePrepare);
    const second = await publishFacts(years, store, fakePrepare);
    expect(second).toMatchObject({ uploaded: 0, changed: 0, deleted: 0, removed: 0, credits: 0 });
    expect(store.uploads).toHaveLength(1);
  });

  it('publica los créditos de cada década tocada, solo con los hechos con imagen', async () => {
    const store = memoryStore();
    const summary = await publishFacts(
      [
        { year: 1955, facts: [fact('1955-01'), fact('1955-02', { image: null })] },
        { year: 1958, facts: [fact('1958-01')] },
        { year: 1961, facts: [fact('1961-01', { image: null })] },
      ],
      store,
      fakePrepare,
    );
    expect(summary.credits).toBe(2);
    expect(JSON.parse(store.credits.get(1950) ?? '')).toEqual([
      { year: 1955, text: 'Hecho 1955-01', author: 'Autora' },
      { year: 1958, text: 'Hecho 1958-01', author: 'Autora' },
    ]);
    expect(store.credits.get(1960)).toBe('[]\n');
  });

  it('no reescribe los créditos que no han cambiado', async () => {
    const store = memoryStore();
    const years = [{ year: 1955, facts: [fact('1955-01')] }];
    await publishFacts(years, store, fakePrepare);
    const second = await publishFacts(years, store, fakePrepare);
    expect(second.credits).toBe(0);
  });

  it('quita los hechos que ya no están y borra las imágenes huérfanas', async () => {
    const store = memoryStore();
    await publishFacts(
      [{ year: 1955, facts: [fact('1955-01'), fact('1955-02')] }],
      store,
      fakePrepare,
    );
    const summary = await publishFacts(
      [{ year: 1955, facts: [fact('1955-02')] }],
      store,
      fakePrepare,
    );
    expect(summary).toMatchObject({ deleted: 1, removed: 1 });
    expect([...store.bucket]).toEqual(['1955/1955-02-00000022.webp']);
  });

  it('si falla a medias, actualiza los créditos de los años ya publicados y propaga el error', async () => {
    const store = memoryStore();
    const failing: Prepare = (f) =>
      f.id.startsWith('1984') ? Promise.reject(new Error('HTTP 404')) : fakePrepare(f);
    await expect(
      publishFacts(
        [
          { year: 1981, facts: [fact('1981-01')] },
          { year: 1984, facts: [fact('1984-01')] },
          { year: 1991, facts: [fact('1991-01')] },
        ],
        store,
        failing,
      ),
    ).rejects.toThrow('HTTP 404');
    expect(JSON.parse(store.credits.get(1980) ?? '')).toEqual([
      { year: 1981, text: 'Hecho 1981-01', author: 'Autora' },
    ]);
    expect(store.credits.has(1990)).toBe(false);
  });
});

describe('cachedPrepare', () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'bn-prepare-'));
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('descarga y prepara una vez y reutiliza la caché', async () => {
    const jpeg = await sharp({
      create: { width: 2000, height: 1000, channels: 3, background: '#a52' },
    })
      .jpeg()
      .toBuffer();
    const download = vi.fn(() => Promise.resolve(jpeg));
    const prepare = cachedPrepare(dir, download);
    const f = fact('1987-04') as Fact & { image: NonNullable<Fact['image']> };
    const first = await prepare(f);
    const second = await prepare(f);
    expect(download).toHaveBeenCalledOnce();
    expect([first.width, first.height]).toEqual([960, 480]);
    expect(second).toMatchObject({ path: first.path, width: 960, height: 480 });
    expect((await second.data()).equals(await first.data())).toBe(true);
  });

  it('si falta la imagen preparada en la caché, la prepara de nuevo', async () => {
    const jpeg = await sharp({
      create: { width: 100, height: 50, channels: 3, background: '#a52' },
    })
      .jpeg()
      .toBuffer();
    const download = vi.fn(() => Promise.resolve(jpeg));
    const prepare = cachedPrepare(dir, download);
    const f = fact('1987-04') as Fact & { image: NonNullable<Fact['image']> };
    await prepare(f);
    for (const name of await readdir(dir)) {
      if (name.endsWith('.webp')) await rm(path.join(dir, name));
    }
    const again = await prepare(f);
    expect(download).toHaveBeenCalledTimes(2);
    expect((await again.data()).length).toBeGreaterThan(0);
  });
});
