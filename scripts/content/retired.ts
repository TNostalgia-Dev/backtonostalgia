// Preguntas vetadas: las que se publicaron en el historial del repositorio
// público (content/days/, borrado en 0e4e63d). Se comparan por su huella
// SHA-256 tras normalizar, sin guardar el texto (cambio repositorio-publico,
// design.md, decisión 4).
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { normalize } from '../../src/domain/normalize.ts';
import { dateFromFileName, type ContentIssue } from './schema.ts';

/** Fichero con las huellas, generado por retired-prompts.ts. */
export const RETIRED_PROMPTS_FILE = path.resolve(import.meta.dirname, 'retired-prompts.json');

/** Huella de una pregunta: SHA-256 en hexadecimal de la pregunta normalizada. */
export function promptFingerprint(prompt: string): string {
  return createHash('sha256').update(normalize(prompt), 'utf8').digest('hex');
}

/** Lee la lista de huellas vetadas. */
export async function loadRetiredPrompts(file = RETIRED_PROMPTS_FILE): Promise<Set<string>> {
  return new Set(JSON.parse(await readFile(file, 'utf8')) as string[]);
}

/** Preguntas (con su posición) de un día leído del JSON, sin validar. */
export function promptsOf(data: unknown): { index: number; prompt: string }[] {
  const questions = (data as { questions?: unknown } | null)?.questions;
  if (!Array.isArray(questions)) {
    return [];
  }
  return questions.flatMap((question: unknown, index) => {
    const prompt = (question as { prompt?: unknown } | null)?.prompt;
    return typeof prompt === 'string' ? [{ index, prompt }] : [];
  });
}

/**
 * Errores de los días posteriores a today que usan una pregunta vetada. Los
 * días ya jugados la usaron cuando aún estaba en el repositorio y no cuentan.
 */
export function retiredPromptIssues(
  files: readonly { name: string; data: unknown }[],
  retired: ReadonlySet<string>,
  today: string,
): ContentIssue[] {
  return files.flatMap(({ name, data }) => {
    const date = dateFromFileName(name);
    if (date === null || date <= today) {
      return [];
    }
    return promptsOf(data)
      .filter(({ prompt }) => retired.has(promptFingerprint(prompt)))
      .map(({ index, prompt }) => ({
        file: name,
        path: `questions[${String(index)}].prompt`,
        message: `pregunta ya publicada en el historial del repositorio público: "${prompt}"`,
      }));
  });
}
