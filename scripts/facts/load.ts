// Lectura y escritura de los hechos del año (years/AAAA.json del repositorio
// privado del contenido), compartida por los comandos content:facts:*.
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  validateFacts,
  yearFromFileName,
  type Fact,
  type FactsIssue,
  type FactsValidation,
  type ValidateFactsOptions,
  type YearFile,
} from './schema.ts';

/** Variable de entorno con la carpeta years/, si no está en el sitio por defecto. */
export const FACTS_DIR_ENV = 'BN_FACTS_DIR';

/** Carpeta por defecto: years/ del repositorio privado clonado junto a este. */
export const DEFAULT_FACTS_DIR = path.resolve(
  import.meta.dirname,
  '../../../backtonostalgia-contenido/years',
);

/** Carpeta de los años: el argumento --dir, la variable BN_FACTS_DIR o la de por defecto. */
export function resolveFactsDir(
  explicit?: string,
  env: Record<string, string | undefined> = process.env,
): string {
  const chosen = explicit ?? env[FACTS_DIR_ENV];
  return chosen === undefined || chosen === '' ? DEFAULT_FACTS_DIR : path.resolve(chosen);
}

export class FactsDirMissing extends Error {
  override name = 'FactsDirMissing';
}

async function isDirectory(dir: string): Promise<boolean> {
  try {
    return (await stat(dir)).isDirectory();
  } catch {
    return false;
  }
}

async function assertDirectory(dir: string): Promise<void> {
  if (!(await isDirectory(dir))) {
    throw new FactsDirMissing(
      `No se encuentra la carpeta de los hechos: ${dir}. Clona el repositorio privado ` +
        `TNostalgia-Dev/backtonostalgia-contenido junto a este o indica su carpeta years/ ` +
        `con --dir o con la variable ${FACTS_DIR_ENV}.`,
    );
  }
}

/** Lee y valida todos los años. */
export async function loadFacts(
  dir = resolveFactsDir(),
  options: ValidateFactsOptions = {},
): Promise<FactsValidation> {
  await assertDirectory(dir);
  const names = (await readdir(dir)).filter((name) => name.endsWith('.json'));
  const parseIssues: FactsIssue[] = [];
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
  const result = validateFacts(files, options);
  return parseIssues.length === 0
    ? result
    : { issues: [...parseIssues, ...result.issues], warnings: result.warnings, years: [] };
}

/** Años de un rango (ambos incluidos) que ya tienen fichero, ya validados. */
export function yearsInRange(years: readonly YearFile[], from?: number, to?: number): YearFile[] {
  return years.filter(
    (y) => (from === undefined || y.year >= from) && (to === undefined || y.year <= to),
  );
}

export function yearFilePath(dir: string, year: number): string {
  return path.join(dir, `${String(year)}.json`);
}

/** Lee un año sin validarlo del todo (para las herramientas que lo modifican). */
export async function readYear(dir: string, year: number): Promise<YearFile> {
  const data = JSON.parse(await readFile(yearFilePath(dir, year), 'utf8')) as YearFile;
  return data;
}

/** Orden fijo de las claves, para que los ficheros cambien lo mínimo. */
const FACT_KEYS: readonly (keyof Fact)[] = [
  'id',
  'text',
  'category',
  'scope',
  'more_info',
  'wikidata',
  'related',
  'image',
  'rejected_images',
  'reviewed',
];

function ordered(fact: Fact): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of FACT_KEYS) {
    if (fact[key] !== undefined) {
      out[key] = fact[key];
    }
  }
  return out;
}

export async function writeYear(dir: string, file: YearFile): Promise<void> {
  await mkdir(dir, { recursive: true });
  const data = { year: file.year, facts: file.facts.map(ordered) };
  await writeFile(yearFilePath(dir, file.year), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

/** Años de los ficheros que hay en la carpeta, ordenados. */
export async function listYears(dir: string): Promise<number[]> {
  await assertDirectory(dir);
  return (await readdir(dir))
    .map(yearFromFileName)
    .filter((year): year is number => year !== null)
    .sort((a, b) => a - b);
}

export function formatIssue(issue: FactsIssue): string {
  return `${issue.file}${issue.path === '' ? '' : ` (${issue.path})`}: ${issue.message}`;
}

export function printWarnings(warnings: readonly FactsIssue[]): void {
  if (warnings.length === 0) {
    return;
  }
  console.warn(`${String(warnings.length)} avisos para revisar a mano (no impiden cargar):`);
  for (const warning of warnings) {
    console.warn(`  ! ${formatIssue(warning)}`);
  }
}

/** Lee --from y --to (años), o falla con un mensaje. */
export function parseRange(from?: string, to?: string): { from?: number; to?: number } {
  const parse = (value: string | undefined, name: string): number | undefined => {
    if (value === undefined) return undefined;
    if (!/^[0-9]{4}$/.test(value)) {
      throw new RangeError(`${name} debe ser un año AAAA`);
    }
    return Number(value);
  };
  const range = { from: parse(from, '--from'), to: parse(to, '--to') };
  if (range.from !== undefined && range.to !== undefined && range.from > range.to) {
    throw new RangeError('--from no puede ser posterior a --to');
  }
  return range;
}
