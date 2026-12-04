import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CONTENT_DIR_ENV,
  ContentDirMissing,
  DEFAULT_DAYS_DIR,
  loadContent,
  resolveContentDir,
} from './load.ts';

describe('resolveContentDir', () => {
  it('usa --dir antes que la variable de entorno', () => {
    expect(resolveContentDir('a/days', { [CONTENT_DIR_ENV]: 'b/days' })).toBe(
      path.resolve('a/days'),
    );
  });

  it('usa BN_CONTENT_DIR si no hay --dir', () => {
    expect(resolveContentDir(undefined, { [CONTENT_DIR_ENV]: 'b/days' })).toBe(
      path.resolve('b/days'),
    );
  });

  it('por defecto usa days/ del repositorio privado clonado junto a este', () => {
    expect(resolveContentDir(undefined, {})).toBe(DEFAULT_DAYS_DIR);
    expect(resolveContentDir(undefined, { [CONTENT_DIR_ENV]: '' })).toBe(DEFAULT_DAYS_DIR);
    expect(DEFAULT_DAYS_DIR.endsWith(path.join('backtonostalgia-contenido', 'days'))).toBe(true);
  });
});

describe('loadContent', () => {
  let dir: string | undefined;

  afterEach(async () => {
    if (dir !== undefined) await rm(dir, { recursive: true, force: true });
    dir = undefined;
  });

  it('falla con la ruta y la variable si la carpeta no existe', async () => {
    const missing = path.join(tmpdir(), 'bn-no-existe', 'days');
    const promise = loadContent(missing);
    await expect(promise).rejects.toBeInstanceOf(ContentDirMissing);
    await expect(promise).rejects.toThrow(missing);
    await expect(promise).rejects.toThrow(CONTENT_DIR_ENV);
  });

  it('lee los ficheros JSON de la carpeta indicada', async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'bn-days-'));
    await writeFile(path.join(dir, '2030-01-01.json'), '{ no es json', 'utf8');
    const { issues } = await loadContent(dir);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.file).toBe('2030-01-01.json');
  });
});
