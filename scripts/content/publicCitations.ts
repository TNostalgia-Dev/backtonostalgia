// Citas del contenido no jugado en el repositorio público: los specs, tests y
// documentos no pueden citar las preguntas ni las respuestas raras de un día
// que aún no se ha jugado (cambio ejemplos-sin-contenido-real, design.md,
// decisiones 1 a 3). Es la comprobación hermana de las preguntas vetadas
// (retired.ts): aquella mira el historial; esta, los ficheros actuales.
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { normalize } from '../../src/domain/normalize.ts';
import { TIER_INFO, type Tier } from '../../src/domain/tiers.ts';
import type { ContentIssue, ValidDay } from './schema.ts';

/** Fichero de texto del repositorio público, con su ruta relativa a la raíz. */
export interface PublicFile {
  path: string;
  text: string;
}

/** Rarezas cuyas respuestas no se pueden citar junto a su pregunta. */
export const RARE_TIERS: ReadonlySet<Tier> = new Set(['retro', 'vintage', 'reliquia']);

/** Carpeta excluida: historial de cambios ya publicado, que no se edita. */
export const ARCHIVE_DIR = 'openspec/changes/archive/';

/** Bytes que se miran para decidir si un fichero es binario, como hace git. */
const BINARY_SNIFF_BYTES = 8000;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Comprueba si un término normalizado aparece como palabras completas en un
 * texto normalizado. No usa \b porque no reconoce la ñ como letra.
 */
function wholeWords(term: string): RegExp {
  return new RegExp(`(?:^|[^a-z0-9ñ])${escapeRegExp(term)}(?:$|[^a-z0-9ñ])`);
}

/**
 * Citas de los días desde today (incluido) en los ficheros dados: el
 * enunciado de una pregunta, si tiene dos o más palabras, y las respuestas
 * "Retro", "Vintage" o la Reliquia en un fichero que contiene su enunciado.
 */
export function publicCitationIssues(
  days: readonly ValidDay[],
  files: readonly PublicFile[],
  today: string,
): ContentIssue[] {
  const texts = files.map((file) => ({ path: file.path, text: normalize(file.text) }));
  const issues: ContentIssue[] = [];

  for (const day of days) {
    if (day.date < today) {
      continue;
    }
    const file = `${day.date}.json`;
    day.content.questions.forEach((question, index) => {
      const prompt = normalize(question.prompt);
      if (prompt === '') {
        return;
      }
      const promptPattern = wholeWords(prompt);
      const rare = question.answers
        .filter((answer) => RARE_TIERS.has(answer.tier))
        .map((answer) => ({ answer, pattern: wholeWords(normalize(answer.label)) }));

      for (const { path: where, text } of texts) {
        if (!promptPattern.test(text)) {
          continue;
        }
        if (prompt.includes(' ')) {
          issues.push({
            file,
            path: `questions[${String(index)}].prompt`,
            message: `pregunta de un día no jugado citada en ${where}: "${question.prompt}"`,
          });
        }
        for (const { answer, pattern } of rare) {
          if (pattern.test(text)) {
            issues.push({
              file,
              path: `questions[${String(index)}].answers`,
              message:
                `respuesta "${answer.label}" (${TIER_INFO[answer.tier].label}) de "${question.prompt}" ` +
                `citada en ${where} junto a su pregunta`,
            });
          }
        }
      }
    });
  }
  return issues;
}

/** No se pueden listar los ficheros del repositorio público. */
export class PublicFilesUnavailable extends Error {}

const run = promisify(execFile);

/**
 * Ficheros de texto del repositorio público que git no ignora, commiteados o
 * nuevos, fuera de openspec/changes/archive/ y sin los binarios.
 */
export async function readPublicFiles(cwd = import.meta.dirname): Promise<PublicFile[]> {
  let root: string;
  let listing: string;
  try {
    root = (await run('git', ['rev-parse', '--show-toplevel'], { cwd })).stdout.trim();
    listing = (
      await run('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
        cwd: root,
        maxBuffer: 64 * 1024 * 1024,
      })
    ).stdout;
  } catch (error) {
    throw new PublicFilesUnavailable(
      `No se pueden listar los ficheros del repositorio público con git (${(error as Error).message.trim()}). ` +
        'Ejecuta el comando desde un clon del repositorio con git instalado.',
    );
  }

  const paths = [...new Set(listing.split('\0').filter((name) => name !== ''))].filter(
    (name) => !name.startsWith(ARCHIVE_DIR),
  );
  const files: PublicFile[] = [];
  for (const name of paths) {
    let bytes: Buffer;
    try {
      bytes = await readFile(path.join(root, name));
    } catch {
      // Borrado del disco pero aún en el índice: no se publica tal cual.
      continue;
    }
    if (bytes.subarray(0, BINARY_SNIFF_BYTES).includes(0)) {
      continue;
    }
    files.push({ path: name, text: bytes.toString('utf8') });
  }
  return files;
}

/** Citas de los días desde today en los ficheros del repositorio público. */
export async function findPublicCitations(
  days: readonly ValidDay[],
  today: string,
  cwd?: string,
): Promise<ContentIssue[]> {
  return publicCitationIssues(days, await readPublicFiles(cwd), today);
}
