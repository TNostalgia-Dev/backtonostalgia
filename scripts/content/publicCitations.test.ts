import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Tier } from '../../src/domain/tiers.ts';
import {
  publicCitationIssues,
  PublicFilesUnavailable,
  readPublicFiles,
  type PublicFile,
} from './publicCitations.ts';
import type { ValidDay } from './schema.ts';

// Solo ejemplos inventados (spec de platform-security de este cambio): nunca
// preguntas ni respuestas del repositorio de contenido.
const TODAY = '2030-01-10';
const run = promisify(execFile);

function day(date: string, questions: [string, [string, Tier][]][]): ValidDay {
  return {
    date,
    number: 1,
    content: {
      questions: questions.map(([prompt, answers]) => ({
        prompt,
        answers: answers.map(([label, tier]) => ({ label, tier })),
      })),
    },
  };
}

const hotel = day('2030-01-11', [
  [
    'Cosas que hay en un hotel',
    [
      ['Recepción', 'siempre'],
      ['Botones', 'retro'],
    ],
  ],
]);
const marsupiales = day('2030-01-12', [
  [
    'Marsupiales',
    [
      ['Canguro', 'siempre'],
      ['Numbat', 'vintage'],
      ['Wombat', 'reliquia'],
    ],
  ],
]);
const file = (path: string, text: string): PublicFile => ({ path, text });

describe('publicCitationIssues', () => {
  it('señala el enunciado de un día no jugado citado en un test, con el día, el texto y el fichero', () => {
    const issues = publicCitationIssues(
      [hotel],
      [file('scripts/content/schema.test.ts', "place('Cosas que hay en un hotel', [])")],
      TODAY,
    );
    expect(issues).toEqual([
      {
        file: '2030-01-11.json',
        path: 'questions[0].prompt',
        message:
          'pregunta de un día no jugado citada en scripts/content/schema.test.ts: "Cosas que hay en un hotel"',
      },
    ]);
  });

  it('ignora mayúsculas, tildes y espacios repetidos', () => {
    const issues = publicCitationIssues(
      [hotel],
      [file('a.md', 'COSAS  QUE HÁY en un HOTEL')],
      TODAY,
    );
    expect(issues).toHaveLength(1);
  });

  it('también protege el día de juego en curso', () => {
    const today = day(TODAY, [['Cosas que hay en un hotel', []]]);
    expect(
      publicCitationIssues([today], [file('a.md', 'cosas que hay en un hotel')], TODAY),
    ).toHaveLength(1);
  });

  it('no señala los días ya jugados', () => {
    const played = day('2030-01-09', [['Cosas que hay en un hotel', [['Botones', 'retro']]]]);
    expect(
      publicCitationIssues([played], [file('a.md', 'Cosas que hay en un hotel: Botones')], TODAY),
    ).toEqual([]);
  });

  it('señala una respuesta rara junto a su pregunta', () => {
    const issues = publicCitationIssues(
      [marsupiales],
      [file('openspec/specs/x/spec.md', '"Numbat" es una respuesta de "Marsupiales"')],
      TODAY,
    );
    expect(issues).toEqual([
      {
        file: '2030-01-12.json',
        path: 'questions[0].answers',
        message:
          'respuesta "Numbat" (Vintage) de "Marsupiales" citada en openspec/specs/x/spec.md junto a su pregunta',
      },
    ]);
  });

  it('no señala un enunciado de una sola palabra sin respuestas raras', () => {
    expect(
      publicCitationIssues(
        [marsupiales],
        [file('DESIGN.md', 'Marsupiales, como el canguro')],
        TODAY,
      ),
    ).toEqual([]);
  });

  it('no señala una respuesta rara sin su pregunta', () => {
    expect(
      publicCitationIssues([marsupiales], [file('a.md', 'El numbat y el wombat')], TODAY),
    ).toEqual([]);
  });

  it('no señala las respuestas obvias aunque estén junto a su pregunta', () => {
    expect(
      publicCitationIssues([hotel], [file('a.md', 'Cosas que hay en un hotel')], TODAY).map(
        (issue) => issue.path,
      ),
    ).toEqual(['questions[0].prompt']);
  });

  it('solo cuenta palabras completas', () => {
    const cesta = day('2030-01-11', [['Cosas que son de mimbre', [['Cesta', 'vintage']]]]);
    const issues = publicCitationIssues(
      [cesta],
      [file('a.md', 'Cosas que son de mimbres, con cestas')],
      TODAY,
    );
    expect(issues).toEqual([]);
  });

  it('cuenta la ñ como letra al buscar palabras completas', () => {
    const ano = day('2030-01-11', [['Cosas de un año', []]]);
    expect(publicCitationIssues([ano], [file('a.md', 'cosas de un añoso')], TODAY)).toEqual([]);
    expect(publicCitationIssues([ano], [file('a.md', 'cosas de un ano')], TODAY)).toEqual([]);
    expect(publicCitationIssues([ano], [file('a.md', '(cosas de un año)')], TODAY)).toHaveLength(1);
  });

  it('da una cita por fichero', () => {
    const issues = publicCitationIssues(
      [hotel],
      [file('a.md', 'Cosas que hay en un hotel'), file('b.ts', 'cosas que hay en un hotel')],
      TODAY,
    );
    expect(issues.map((issue) => issue.message)).toEqual([
      'pregunta de un día no jugado citada en a.md: "Cosas que hay en un hotel"',
      'pregunta de un día no jugado citada en b.ts: "Cosas que hay en un hotel"',
    ]);
  });
});

describe('readPublicFiles', () => {
  let repo: string;

  beforeAll(async () => {
    repo = await mkdtemp(path.join(tmpdir(), 'bn-public-'));
    const git = (...args: string[]) => run('git', args, { cwd: repo });
    await git('init', '-q');
    const write = async (name: string, content: string | Buffer) => {
      await mkdir(path.dirname(path.join(repo, name)), { recursive: true });
      await writeFile(path.join(repo, name), content);
    };
    await write('.gitignore', 'ignorado.txt\n');
    await write('commiteado.md', 'en el índice');
    await write('nuevo.md', 'sin commitear');
    await write('ignorado.txt', 'ignorado por git');
    await write('openspec/changes/archive/2030-01-01-x/proposal.md', 'archivado');
    await write('imagen.png', Buffer.from([0x89, 0x50, 0x00, 0x01]));
    await git('add', '.gitignore', 'commiteado.md', 'imagen.png');
  });

  afterAll(async () => {
    await rm(repo, { recursive: true, force: true });
  });

  it('lee lo commiteado y lo nuevo, sin lo ignorado, lo archivado ni los binarios', async () => {
    const files = await readPublicFiles(repo);
    expect(files.map((f) => f.path).sort()).toEqual(['.gitignore', 'commiteado.md', 'nuevo.md']);
    expect(files.find((f) => f.path === 'nuevo.md')?.text).toBe('sin commitear');
  });

  it('funciona desde una subcarpeta del repositorio', async () => {
    const files = await readPublicFiles(path.join(repo, 'openspec'));
    expect(files.map((f) => f.path)).toContain('commiteado.md');
  });

  it('falla con un error claro fuera de un repositorio git', async () => {
    const outside = await mkdtemp(path.join(tmpdir(), 'bn-sin-git-'));
    try {
      await expect(readPublicFiles(outside)).rejects.toBeInstanceOf(PublicFilesUnavailable);
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });
});
