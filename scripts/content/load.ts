// Lectura de los días del contenido (days/*.json), compartida por content:check
// y content:push. El contenido vive en un repositorio privado aparte
// (TNostalgia-Dev/backtonostalgia-contenido), clonado por defecto junto a este
// (cambio endurecer-seguridad, design.md, decisión 1).
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { loadRetiredPrompts, retiredPromptIssues } from './retired.ts';
import { dateFromFileName, validateContent, type ContentIssue, type ValidDay } from './schema.ts';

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

export interface LoadOptions {
  /** Día de juego en curso: las preguntas vetadas solo cuentan después. */
  today?: string;
  /** Huellas de las preguntas vetadas (por defecto, retired-prompts.json). */
  retired?: ReadonlySet<string>;
}

export async function loadContent(
  dir = resolveContentDir(),
  options: LoadOptions = {},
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
  const retiredIssues = retiredPromptIssues(
    files,
    options.retired ?? (await loadRetiredPrompts()),
    options.today ?? gameDayAt(new Date()),
  );
  const issues = [...parseIssues, ...result.issues, ...retiredIssues];
  return parseIssues.length === 0
    ? { ...result, issues }
    : { issues, warnings: result.warnings, days: [] };
}

const MADRID_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

/**
 * Día de juego (AAAA-MM-DD) al que pertenece un instante: la fecha de la hora
 * de Madrid menos 9 horas, como public.challenge_date_at. Se resta a la hora
 * local, no al instante, para que el día del cambio de hora empiece también a
 * las 09:00.
 */
export function gameDayAt(instant: Date): string {
  const parts = Object.fromEntries(
    MADRID_PARTS.formatToParts(instant).map((part) => [part.type, part.value]),
  );
  const date = `${parts.year ?? ''}-${parts.month ?? ''}-${parts.day ?? ''}`;
  if (Number(parts.hour) >= 9) {
    return date;
  }
  const previous = new Date(`${date}T00:00:00Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  return previous.toISOString().slice(0, 10);
}

const plural = (count: number, one: string, many: string) =>
  `${String(count)} ${count === 1 ? one : many}`;

/**
 * Muestra los avisos de revisión, que no impiden cargar el contenido. Con
 * since, solo los de los días posteriores (los que aún se pueden cambiar) y,
 * al final, cuántos se omiten; con since nulo, todos. Antes del detalle, el
 * número de avisos de cada día.
 */
export function printWarnings(
  warnings: readonly ContentIssue[],
  { since = null }: { since?: string | null } = {},
): void {
  const shown = warnings.filter((warning) => {
    const date = dateFromFileName(warning.file);
    return since === null || date === null || date > since;
  });
  const hidden = warnings.length - shown.length;
  if (shown.length > 0) {
    const scope = since === null ? '' : ` de los días posteriores a ${since}`;
    console.warn(
      `${plural(shown.length, 'aviso', 'avisos')}${scope} para revisar a mano (no impiden cargar):`,
    );
    const perDay = new Map<string, number>();
    for (const warning of shown) {
      perDay.set(warning.file, (perDay.get(warning.file) ?? 0) + 1);
    }
    for (const [file, count] of [...perDay].sort(([a], [b]) => a.localeCompare(b))) {
      console.warn(`  ${file.replace(/.json$/, '')}: ${plural(count, 'aviso', 'avisos')}`);
    }
    for (const warning of shown) {
      console.warn(`  ! ${formatIssue(warning)}`);
    }
  }
  if (hidden > 0) {
    console.warn(
      `${plural(hidden, 'aviso', 'avisos')} de días hasta ${since ?? ''} no se muestran (ya no se pueden cambiar; --todos para verlos)`,
    );
  }
}

export function formatIssue(issue: ContentIssue): string {
  return `${issue.file}${issue.path === '' ? '' : ` (${issue.path})`}: ${issue.message}`;
}
