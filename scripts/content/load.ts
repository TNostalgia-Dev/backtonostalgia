// Lectura de los días del contenido (days/*.json), compartida por content:check
// y content:push. El contenido vive en un repositorio privado aparte
// (TNostalgia-Dev/backtonostalgia-contenido), clonado por defecto junto a este
// (cambio endurecer-seguridad, design.md, decisión 1).
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { validateContent, type ContentIssue, type ValidDay } from './schema.ts';

/** Variable de entorno con la carpeta de los días, si no está en el sitio por defecto. */
export const CONTENT_DIR_ENV = 'BN_CONTENT_DIR';

/** Carpeta por defecto: days/ del repositorio privado clonado junto a este. */
export const DEFAULT_DAYS_DIR = path.resolve(
  import.meta.dirname,
  '../../../backtonostalgia-contenido/days',
);

/** Carpeta de los días: el argumento --dir, la variable BN_CONTENT_DIR o la de por defecto. */
export function resolveContentDir(
  explicit?: string,
  env: Record<string, string | undefined> = process.env,
): string {
  const chosen = explicit ?? env[CONTENT_DIR_ENV];
  return chosen === undefined || chosen === '' ? DEFAULT_DAYS_DIR : path.resolve(chosen);
}

/** No existe la carpeta del contenido. */
export class ContentDirMissing extends Error {
  override name = 'ContentDirMissing';
}

async function isDirectory(dir: string): Promise<boolean> {
  try {
    return (await stat(dir)).isDirectory();
  } catch {
    return false;
  }
}

export async function loadContent(
  dir = resolveContentDir(),
): Promise<{ issues: ContentIssue[]; warnings: ContentIssue[]; days: ValidDay[] }> {
  if (!(await isDirectory(dir))) {
    throw new ContentDirMissing(
      `No se encuentra la carpeta del contenido: ${dir}. Clona el repositorio privado ` +
        `TNostalgia-Dev/backtonostalgia-contenido junto a este o indica su carpeta days/ ` +
        `con --dir o con la variable ${CONTENT_DIR_ENV}.`,
    );
  }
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
