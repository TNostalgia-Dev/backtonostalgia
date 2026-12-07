import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_FACTS_DIR,
  FactsDirMissing,
  listYears,
  loadFacts,
  parseRange,
  readYear,
  resolveFactsDir,
  writeYear,
  yearsInRange,
} from './load.ts';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'bn-facts-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const FACT = {
  id: '1934-01',
  text: 'Hecho de 1934',
  category: 'musica',
  scope: 'espana',
  more_info: 'https://es.wikipedia.org/wiki/1934',
  image: null,
};

describe('resolveFactsDir', () => {
  it('usa --dir, después BN_FACTS_DIR y si no la carpeta por defecto', () => {
    expect(resolveFactsDir('otra', {})).toBe(path.resolve('otra'));
    expect(resolveFactsDir(undefined, { BN_FACTS_DIR: 'env' })).toBe(path.resolve('env'));
    expect(resolveFactsDir(undefined, {})).toBe(DEFAULT_FACTS_DIR);
    expect(DEFAULT_FACTS_DIR.endsWith(path.join('backtonostalgia-contenido', 'years'))).toBe(true);
  });
});

describe('loadFacts', () => {
  it('falla con un mensaje claro si no existe la carpeta', async () => {
    await expect(loadFacts(path.join(dir, 'no-existe'))).rejects.toBeInstanceOf(FactsDirMissing);
  });

  it('valida los ficheros de la carpeta', async () => {
    await writeFile(path.join(dir, '1934.json'), JSON.stringify({ year: 1934, facts: [FACT] }));
    const result = await loadFacts(dir);
    expect(result.issues).toEqual([]);
    expect(result.years.map((y) => y.year)).toEqual([1934]);
  });

  it('informa de un JSON roto', async () => {
    await writeFile(path.join(dir, '1934.json'), '{');
    const result = await loadFacts(dir);
    expect(result.issues[0]?.message).toContain('JSON no válido');
    expect(result.years).toEqual([]);
  });
});

describe('readYear y writeYear', () => {
  it('escriben con un orden de claves fijo y leen lo escrito', async () => {
    const shuffled = {
      reviewed: null,
      image: null,
      id: '1934-01',
      more_info: FACT.more_info,
      scope: 'espana',
      category: 'musica',
      text: FACT.text,
    };
    await writeYear(dir, { year: 1934, facts: [shuffled as never] });
    const text = await readFile(path.join(dir, '1934.json'), 'utf8');
    expect(Object.keys((JSON.parse(text) as { facts: object[] }).facts[0] ?? {})).toEqual([
      'id',
      'text',
      'category',
      'scope',
      'more_info',
      'image',
      'reviewed',
    ]);
    expect(text.endsWith('}\n')).toBe(true);
    expect((await readYear(dir, 1934)).facts[0]?.id).toBe('1934-01');
    expect(await listYears(dir)).toEqual([1934]);
  });
});

describe('rangos', () => {
  it('yearsInRange filtra por año, ambos incluidos', () => {
    const years = [1949, 1950, 1959, 1960].map((year) => ({ year, facts: [] }));
    expect(yearsInRange(years, 1950, 1959).map((y) => y.year)).toEqual([1950, 1959]);
    expect(yearsInRange(years).map((y) => y.year)).toEqual([1949, 1950, 1959, 1960]);
  });

  it('parseRange valida los años', () => {
    expect(parseRange('1950', '1959')).toEqual({ from: 1950, to: 1959 });
    expect(() => parseRange('50')).toThrow('--from');
    expect(() => parseRange('1960', '1950')).toThrow('posterior');
  });
});
