// Lectura de content/days/*.json, compartida por content:check y content:push.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { validateContent, type ContentIssue, type ValidDay } from './schema.ts';

export const DAYS_DIR = path.resolve(import.meta.dirname, '../../content/days');

export async function loadContent(
  dir = DAYS_DIR,
): Promise<{ issues: ContentIssue[]; days: ValidDay[] }> {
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
    : { issues: [...parseIssues, ...result.issues], days: [] };
}

export function formatIssue(issue: ContentIssue): string {
  return `${issue.file}${issue.path === '' ? '' : ` (${issue.path})`}: ${issue.message}`;
}
