// Aprobación del agente (spec year-facts, "Revisión antes de publicar"; cambio
// ampliar-hechos-por-ano, design.md, decisión 4): aprueba solo los hechos
// indicados, y solo si el fichero del año es válido y sus enlaces existen. Si
// algo falla no aprueba ninguno.
import { readFile } from 'node:fs/promises';
import { checkLinks, type LinkChecker } from './links.ts';
import { formatIssue, yearFilePath } from './load.ts';
import { applyAction } from './reviewActions.ts';
import { isReviewed, validateFacts, type FactsIssue } from './schema.ts';

export class ApprovalFailure extends Error {
  override name = 'ApprovalFailure';
  readonly problems: readonly string[];
  constructor(problems: readonly string[]) {
    super(`No se aprueba ningún hecho:\n${problems.map((p) => `  ✗ ${p}`).join('\n')}`);
    this.problems = problems;
  }
}

/** Lee "1953-01,1953-04" y comprueba que todos los ids son del año. */
export function parseIds(raw: string, year: number): string[] {
  const ids = [
    ...new Set(
      raw
        .split(',')
        .map((id) => id.trim())
        .filter((id) => id !== ''),
    ),
  ];
  if (ids.length === 0) {
    throw new ApprovalFailure(['Indica los hechos con --ids AAAA-NN,AAAA-NN']);
  }
  const foreign = ids.filter((id) => !id.startsWith(`${String(year)}-`));
  if (foreign.length > 0) {
    throw new ApprovalFailure([`Estos ids no son de ${String(year)}: ${foreign.join(', ')}`]);
  }
  return ids;
}

export interface ApprovalResult {
  approved: string[];
  alreadyReviewed: string[];
  warnings: FactsIssue[];
}

export async function approveFacts(
  dir: string,
  year: number,
  ids: readonly string[],
  checker: LinkChecker,
): Promise<ApprovalResult> {
  const name = `${String(year)}.json`;
  const data = JSON.parse(await readFile(yearFilePath(dir, year), 'utf8')) as unknown;
  const validation = validateFacts([{ name, data }]);
  if (validation.issues.length > 0) {
    throw new ApprovalFailure(validation.issues.map(formatIssue));
  }
  const file = validation.years[0];
  if (file === undefined) {
    throw new ApprovalFailure([`No se puede leer ${name}`]);
  }
  const facts = ids.map((id) => file.facts.find((fact) => fact.id === id));
  const unknown = ids.filter((_, i) => facts[i] === undefined);
  if (unknown.length > 0) {
    throw new ApprovalFailure([`No existen en ${name}: ${unknown.join(', ')}`]);
  }
  const selected = facts.filter((fact) => fact !== undefined);
  const links = await checkLinks(checker, name, selected);
  if (links.issues.length > 0) {
    throw new ApprovalFailure(links.issues.map(formatIssue));
  }

  const approved: string[] = [];
  const alreadyReviewed: string[] = [];
  for (const fact of selected) {
    if (isReviewed(fact)) {
      alreadyReviewed.push(fact.id);
      continue;
    }
    await applyAction(dir, { action: 'approve', year, id: fact.id });
    approved.push(fact.id);
  }
  return { approved, alreadyReviewed, warnings: links.warnings };
}
