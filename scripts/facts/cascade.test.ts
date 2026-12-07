import { describe, expect, it } from 'vitest';
import { fillYearImages, formatSummary } from './cascade.ts';
import { reviewHash, type Fact, type FactImage } from './schema.ts';
import type { ImageSource } from './sources/index.ts';

const IMAGE: FactImage = {
  source: 'wikidata',
  page_url: 'https://commons.wikimedia.org/wiki/File:A.jpg',
  download_url: 'https://upload.wikimedia.org/a.jpg',
  author: 'Autora',
  license: 'CC BY 4.0',
  license_url: 'https://creativecommons.org/licenses/by/4.0/',
  alt: 'Foto',
};

function fact(id: string, overrides: Partial<Fact> = {}): Fact {
  return {
    id,
    text: `Hecho ${id}`,
    category: 'cine',
    scope: 'espana',
    more_info: `https://es.wikipedia.org/wiki/${id}`,
    image: null,
    ...overrides,
  };
}

function source(
  name: FactImage['source'],
  answer: (f: Fact) => FactImage | null,
  log: string[] = [],
): ImageSource {
  return {
    name,
    find(f) {
      log.push(`${name}:${f.id}`);
      return Promise.resolve(answer(f));
    },
  };
}

describe('fillYearImages', () => {
  it('recorre la cascada en orden para cada hecho sin imagen', async () => {
    const log: string[] = [];
    const { file, summary, changed } = await fillYearImages(
      { year: 1960, facts: [fact('1960-01'), fact('1960-02')] },
      [
        source('wikidata', (f) => (f.id === '1960-01' ? IMAGE : null), log),
        source('commons', () => null, log),
        source(
          'openverse',
          (f) => ({ ...IMAGE, source: 'openverse', page_url: `https://x.org/${f.id}` }),
          log,
        ),
      ],
    );
    expect(log).toEqual([
      'wikidata:1960-01',
      'wikidata:1960-02',
      'commons:1960-02',
      'openverse:1960-02',
    ]);
    expect(file.facts.map((f) => f.image?.source)).toEqual(['wikidata', 'openverse']);
    expect(summary.bySource).toEqual({ wikidata: 1, openverse: 1 });
    expect(changed).toBe(true);
  });

  it('si ninguna fuente tiene imagen, el hecho pasa a "Ilustración"', async () => {
    const { file, summary, changed } = await fillYearImages(
      { year: 1960, facts: [fact('1960-01')] },
      [source('wikidata', () => null), source('openverse', () => null)],
    );
    expect(file.facts[0]?.image).toBeNull();
    expect(summary.bySource).toEqual({ ilustracion: 1 });
    expect(changed).toBe(false);
    expect(formatSummary(summary)).toBe('ilustracion: 1 · 0 sin mirar (con imagen o revisados)');
  });

  it('no toca los hechos con imagen ni los revisados con ilustración', async () => {
    const log: string[] = [];
    const approved = fact('1960-02');
    const { summary } = await fillYearImages(
      {
        year: 1960,
        facts: [fact('1960-01', { image: IMAGE }), { ...approved, reviewed: reviewHash(approved) }],
      },
      [source('wikidata', () => IMAGE, log)],
    );
    expect(log).toEqual([]);
    expect(summary.skipped).toBe(2);
  });
});
