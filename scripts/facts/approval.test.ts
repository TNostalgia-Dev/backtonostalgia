import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApprovalFailure, approveFacts, parseIds } from './approval.ts';
import type { LinkChecker } from './links.ts';
import { readYear, writeYear } from './load.ts';
import { isReviewed, reviewHash, type Fact } from './schema.ts';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'bn-approve-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function fact(id: string, title = `Tema ${id}`): Fact {
  return {
    id,
    text: `Hecho ${id}`,
    category: 'ciencia',
    scope: 'espana',
    more_info: `https://es.wikipedia.org/wiki/${title.replaceAll(' ', '_')}`,
    image: null,
    reviewed: null,
  };
}

/** Todos los artículos existen salvo los de `missing`. */
function checker(missing: string[] = []): LinkChecker {
  return {
    getJson(url) {
      const titles = (new URL(url).searchParams.get('titles') ?? '').split('|');
      return Promise.resolve({
        query: { pages: titles.map((title) => ({ title, missing: missing.includes(title) })) },
      });
    },
    getStatus: () => Promise.resolve(200),
  };
}

describe('parseIds', () => {
  it('lee la lista sin repetidos', () => {
    expect(parseIds('1953-01, 1953-04,1953-01', 1953)).toEqual(['1953-01', '1953-04']);
  });

  it('rechaza ids de otro año o una lista vacía', () => {
    expect(() => parseIds('1953-01,1954-02', 1953)).toThrow(ApprovalFailure);
    expect(() => parseIds('', 1953)).toThrow(ApprovalFailure);
  });
});

describe('approveFacts', () => {
  it('aprueba solo los hechos indicados y deja pendientes los demás', async () => {
    await writeYear(dir, {
      year: 1953,
      facts: [fact('1953-01'), fact('1953-02'), fact('1953-03')],
    });
    const result = await approveFacts(dir, 1953, ['1953-01', '1953-03'], checker());
    expect(result.approved).toEqual(['1953-01', '1953-03']);
    const reviewed = (await readYear(dir, 1953)).facts.map((f) => isReviewed(f));
    expect(reviewed).toEqual([true, false, true]);
  });

  it('no aprueba ninguno si un enlace no existe', async () => {
    await writeYear(dir, {
      year: 1953,
      facts: [fact('1953-01'), fact('1953-02', 'Roto')],
    });
    await expect(
      approveFacts(dir, 1953, ['1953-01', '1953-02'], checker(['Roto'])),
    ).rejects.toThrow(/1953-02: no existe el artículo «Roto»/);
    const facts = (await readYear(dir, 1953)).facts;
    expect(facts.some((f) => isReviewed(f))).toBe(false);
  });

  it('no aprueba ninguno si el id no existe', async () => {
    await writeYear(dir, { year: 1953, facts: [fact('1953-01')] });
    await expect(approveFacts(dir, 1953, ['1953-01', '1953-09'], checker())).rejects.toThrow(
      /No existen en 1953.json: 1953-09/,
    );
    expect(isReviewed((await readYear(dir, 1953)).facts[0])).toBe(false);
  });

  it('no aprueba ninguno si el fichero no es válido', async () => {
    await writeYear(dir, { year: 1953, facts: [{ ...fact('1953-01'), text: '' }] });
    await expect(approveFacts(dir, 1953, ['1953-01'], checker())).rejects.toThrow(ApprovalFailure);
  });

  it('no toca los que ya estaban aprobados', async () => {
    const done = fact('1953-01');
    await writeYear(dir, { year: 1953, facts: [{ ...done, reviewed: reviewHash(done) }] });
    const result = await approveFacts(dir, 1953, ['1953-01'], checker());
    expect(result).toMatchObject({ approved: [], alreadyReviewed: ['1953-01'] });
  });
});
