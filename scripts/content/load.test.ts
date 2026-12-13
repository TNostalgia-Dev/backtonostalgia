import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CONTENT_DIR_ENV,
  ContentDirMissing,
  DEFAULT_DAYS_DIR,
  gameDayAt,
  loadContent,
  printWarnings,
  resolveContentDir,
} from './load.ts';
import { promptFingerprint } from './retired.ts';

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

  describe('preguntas ya publicadas en el historial', () => {
    const retired = new Set([promptFingerprint('Cosas que hay en una cocina')]);
    const today = '2030-01-10';

    async function retiredIssues(name: string, prompt: string) {
      dir = await mkdtemp(path.join(tmpdir(), 'bn-days-'));
      const day = { questions: [{ kind: 'categoria', prompt, answers: ['Nevera'] }] };
      await writeFile(path.join(dir, name), JSON.stringify(day), 'utf8');
      const { issues } = await loadContent(dir, { today, retired });
      return issues.filter((issue) => issue.message.includes('ya publicada en el historial'));
    }

    it('un día futuro con una pregunta vetada da error, con el día y la pregunta', async () => {
      expect(await retiredIssues('2030-01-11.json', 'Cosas que hay en una cocina')).toEqual([
        {
          file: '2030-01-11.json',
          path: 'questions[0].prompt',
          message:
            'pregunta ya publicada en el historial del repositorio público: "Cosas que hay en una cocina"',
        },
      ]);
    });

    it('con otras mayúsculas, tildes o espacios, también', async () => {
      expect(await retiredIssues('2030-01-11.json', '  COSAS que háy en una  cocina')).toHaveLength(
        1,
      );
    });

    it('un día ya jugado (o el de hoy) con esa pregunta no da error', async () => {
      expect(await retiredIssues('2030-01-10.json', 'Cosas que hay en una cocina')).toEqual([]);
      await rm(dir ?? '', { recursive: true, force: true });
      expect(await retiredIssues('2030-01-02.json', 'Cosas que hay en una cocina')).toEqual([]);
    });

    it('un día futuro sin preguntas vetadas pasa', async () => {
      expect(await retiredIssues('2030-01-11.json', 'Cosas que hay en un baño')).toEqual([]);
    });

    it('por defecto usa la lista del repositorio y el día de juego actual', async () => {
      dir = await mkdtemp(path.join(tmpdir(), 'bn-days-'));
      await writeFile(path.join(dir, '2999-01-01.json'), '{"questions":[]}', 'utf8');
      const { issues } = await loadContent(dir);
      expect(issues.some((issue) => issue.message.includes('ya publicada'))).toBe(false);
    });
  });
});

describe('gameDayAt', () => {
  it.each([
    ['invierno, 08:59 en Madrid', '2026-12-09T07:59:00Z', '2026-12-08'],
    ['invierno, 09:00 en Madrid', '2026-12-09T08:00:00Z', '2026-12-09'],
    ['verano, 08:59 en Madrid', '2027-07-15T06:59:00Z', '2027-07-14'],
    ['verano, 09:00 en Madrid', '2027-07-15T07:00:00Z', '2027-07-15'],
    ['cambio a verano, 08:59 en Madrid', '2027-03-28T06:59:00Z', '2027-03-27'],
    ['cambio a verano, 09:00 en Madrid', '2027-03-28T07:00:00Z', '2027-03-28'],
    ['cambio a invierno, 08:59 en Madrid', '2026-10-25T07:59:00Z', '2026-10-24'],
    ['cambio a invierno, 09:00 en Madrid', '2026-10-25T08:00:00Z', '2026-10-25'],
  ])('%s', (_, instant, day) => {
    expect(gameDayAt(new Date(instant))).toBe(day);
  });
});

describe('printWarnings', () => {
  const warning = (file: string, message: string) => ({ file, path: 'questions.0', message });
  const warnings = [
    warning('2026-12-07.json', 'a'),
    warning('2026-12-09.json', 'b'),
    warning('2026-12-08.json', 'c'),
    warning('2026-12-09.json', 'd'),
  ];
  const printed = (since?: string | null) => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    printWarnings(warnings, since === undefined ? undefined : { since });
    const lines = spy.mock.calls.map((call) => String(call[0]));
    spy.mockRestore();
    return lines;
  };

  it('con since, solo los días posteriores, con el resumen y lo omitido', () => {
    expect(printed('2026-12-08')).toEqual([
      '2 avisos de los días posteriores a 2026-12-08 para revisar a mano (no impiden cargar):',
      '  2026-12-09: 2 avisos',
      '  ! 2026-12-09.json (questions.0): b',
      '  ! 2026-12-09.json (questions.0): d',
      '2 avisos de días hasta 2026-12-08 no se muestran (ya no se pueden cambiar; --todos para verlos)',
    ]);
  });

  it('sin since, todos los días', () => {
    expect(printed(null)).toEqual([
      '4 avisos para revisar a mano (no impiden cargar):',
      '  2026-12-07: 1 aviso',
      '  2026-12-08: 1 aviso',
      '  2026-12-09: 2 avisos',
      '  ! 2026-12-07.json (questions.0): a',
      '  ! 2026-12-09.json (questions.0): b',
      '  ! 2026-12-08.json (questions.0): c',
      '  ! 2026-12-09.json (questions.0): d',
    ]);
    expect(printed()).toEqual(printed(null));
  });

  it('si todos son de días pasados, solo dice cuántos omite', () => {
    expect(printed('2026-12-09')).toEqual([
      '4 avisos de días hasta 2026-12-09 no se muestran (ya no se pueden cambiar; --todos para verlos)',
    ]);
  });
});
