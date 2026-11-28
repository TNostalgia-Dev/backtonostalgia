// Lectura de content/days/*.json, compartida por content:check y content:push.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { validateContent, type ContentIssue, type ValidDay } from './schema.ts';

export const DAYS_DIR = path.resolve(import.meta.dirname, '../../content/days');

export async function loadContent(
  dir = DAYS_DIR,
): Promise<{ issues: ContentIssue[]; warnings: ContentIssue[]; days: ValidDay[] }> {
  const names = (await readdir(dir)).filter((name) => name.endsWith('.json'));
  const parseIssues: ContentIssue[] = [];
  const files = [];

  for (const name of names) {
    const text = await readFile(path.join(dir, name), 'utf8');
    try {
      files.push({ name, data: JSON.parse(text) as unknown });
    } catch (error) {
      parseIssues.push({
        file: name,
        path: '',
        message: `JSON no válido: ${(error as Error).message}`,
      });
    }
  }

  const result = validateContent(files);
  return parseIssues.length === 0
    ? result
    : { issues: [...parseIssues, ...result.issues], warnings: result.warnings, days: [] };
}

/** Muestra los avisos de revisión, que no impiden cargar el contenido. */
export function printWarnings(warnings: readonly ContentIssue[]): void {
  if (warnings.length === 0) {
    return;
  }
  console.warn(`${String(warnings.length)} avisos para revisar a mano (no impiden cargar):`);
  for (const warning of warnings) {
    console.warn(`  ! ${formatIssue(warning)}`);
  }
}

export function formatIssue(issue: ContentIssue): string {
  return `${issue.file}${issue.path === '' ? '' : ` (${issue.path})`}: ${issue.message}`;
}
