import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  loadRetiredPrompts,
  promptFingerprint,
  promptsOf,
  RETIRED_PROMPTS_FILE,
  retiredPromptIssues,
} from './retired.ts';

describe('promptFingerprint', () => {
  it('da la misma huella sin importar mayúsculas, tildes ni espacios', () => {
    const base = promptFingerprint('Cosas que hay en una cocina');
    expect(promptFingerprint('COSAS QUE HAY EN UNA COCINA')).toBe(base);
    expect(promptFingerprint('Cosas que háy en úna cocina')).toBe(base);
    expect(promptFingerprint('  Cosas   que hay en una  cocina ')).toBe(base);
  });

  it('no confunde la ñ con la n', () => {
    expect(promptFingerprint('Cosas de un año')).not.toBe(promptFingerprint('Cosas de un ano'));
  });

  it('es un SHA-256 en hexadecimal', () => {
    expect(promptFingerprint('Animales')).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('retired-prompts.json', () => {
  it('solo contiene huellas hexadecimales de 64 caracteres, ordenadas y sin repetir', async () => {
    const list = JSON.parse(await readFile(RETIRED_PROMPTS_FILE, 'utf8')) as unknown[];
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((item) => typeof item === 'string' && /^[0-9a-f]{64}$/.test(item))).toBe(
      true,
    );
    expect(new Set(list).size).toBe(list.length);
    expect([...(list as string[])].sort()).toEqual(list);
  });

  it('se lee como un conjunto', async () => {
    expect((await loadRetiredPrompts()).size).toBeGreaterThan(0);
  });
});

describe('promptsOf', () => {
  it('devuelve las preguntas con texto e ignora lo demás', () => {
    expect(
      promptsOf({ questions: [{ prompt: 'A' }, { prompt: 3 }, null, { prompt: 'B' }] }),
    ).toEqual([
      { index: 0, prompt: 'A' },
      { index: 3, prompt: 'B' },
    ]);
    expect(promptsOf(null)).toEqual([]);
    expect(promptsOf({ questions: 'no' })).toEqual([]);
  });
});

describe('retiredPromptIssues', () => {
  const retired = new Set([promptFingerprint('Cosas que hay en una cocina')]);
  const day = (name: string, prompt: string) => ({ name, data: { questions: [{ prompt }] } });

  it('solo da error en los días posteriores al día de juego en curso', () => {
    const issues = retiredPromptIssues(
      [
        day('2030-01-01.json', 'Cosas que hay en una cocina'),
        day('2030-01-02.json', 'Cosas que hay en una cocina'),
        day('no-es-un-dia.json', 'Cosas que hay en una cocina'),
      ],
      retired,
      '2030-01-01',
    );
    expect(issues).toEqual([
      {
        file: '2030-01-02.json',
        path: 'questions[0].prompt',
        message:
          'pregunta ya publicada en el historial del repositorio público: "Cosas que hay en una cocina"',
      },
    ]);
  });
});
