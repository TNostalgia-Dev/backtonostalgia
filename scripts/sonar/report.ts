// Informe de por qué ha fallado el quality gate de SonarQube. Lo usa
// scripts/sonar/cli.ts (llamado desde scripts/sonar-scan.sh) cuando el scanner
// falla. Este módulo no hace E/S salvo a través de la función `get` que recibe,
// para poder probarlo sin un servidor.

/** Filas que se muestran como máximo en cada lista de detalle. */
export const MAX_ROWS = 20;
/** GitHub muestra como máximo 10 anotaciones de error por paso. */
export const MAX_ANNOTATIONS = 10;
/** Elementos que se piden a la API por lista (se filtran y recortan después). */
const PAGE_SIZE = 100;

// ---------------------------------------------------------------------------
// Respuestas de la API de SonarQube (solo los campos que se usan)
// ---------------------------------------------------------------------------

export interface CeTaskResponse {
  task: { status: string; analysisId?: string; errorMessage?: string };
}

export interface Condition {
  status: string;
  metricKey: string;
  comparator?: string;
  errorThreshold?: string;
  actualValue?: string;
}

export interface ProjectStatusResponse {
  projectStatus: { status: string; conditions?: Condition[] };
}

export interface Impact {
  softwareQuality: string;
  severity: string;
}

export interface Issue {
  rule: string;
  component: string;
  line?: number;
  message: string;
  severity?: string;
  impacts?: Impact[];
}

export interface IssuesResponse {
  issues: Issue[];
  paging?: { total: number };
  total?: number;
}

export interface Hotspot {
  component: string;
  line?: number;
  message: string;
  ruleKey: string;
  vulnerabilityProbability?: string;
}

export interface HotspotsResponse {
  hotspots: Hotspot[];
  paging?: { total: number };
}

export interface Measure {
  metric: string;
  value?: string;
}

export interface MeasuresResponse {
  component: { measures: Measure[] };
}

export interface ComponentTreeResponse {
  components: { key: string; path?: string; measures: Measure[] }[];
}

/** Hace un GET a la API y devuelve el JSON. */
export type Get = (path: string, params: Record<string, string>) => Promise<unknown>;

// ---------------------------------------------------------------------------
// Informe
// ---------------------------------------------------------------------------

export type Quality = 'RELIABILITY' | 'SECURITY' | 'MAINTAINABILITY';

/** Un hallazgo con ubicación: issue o hotspot. */
export interface Finding {
  path: string;
  line?: number;
  rule: string;
  severity?: string;
  message: string;
}

export interface FileRow {
  path: string;
  value: string;
  /** Dato complementario (líneas sin cubrir, líneas duplicadas). */
  extra?: string;
}

export type Detail =
  | { kind: 'findings'; source: Quality | 'HOTSPOT'; items: Finding[]; total: number }
  | {
      kind: 'files';
      metric: 'coverage' | 'duplicated_lines_density';
      items: FileRow[];
      total: number;
    }
  | {
      kind: 'debt';
      ratio?: string;
      minutes?: string;
      items: Finding[];
      total: number;
    };

export interface FailedCondition {
  condition: Condition;
  detail?: Detail;
}

export type GateReport =
  | { status: 'failed'; conditions: FailedCondition[] }
  /** El scanner falló pero el gate está en verde: el fallo es de otra cosa. */
  | { status: 'passed' }
  /** No hay análisis procesado con el que evaluar el gate. */
  | { status: 'analysis-failed'; reason: string };

// ---------------------------------------------------------------------------
// Ficheros de configuración
// ---------------------------------------------------------------------------

/** Lee un fichero .properties sencillo (clave=valor, comentarios con #). */
export function parseProperties(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#') || line.startsWith('!')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    result[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return result;
}

/** Ruta del fichero en el repo a partir de la clave del componente. */
export function componentPath(projectKey: string, component: string): string {
  const prefix = `${projectKey}:`;
  return component.startsWith(prefix) ? component.slice(prefix.length) : component;
}

// ---------------------------------------------------------------------------
// Recogida de datos
// ---------------------------------------------------------------------------

const SEVERITY_ORDER = ['BLOCKER', 'HIGH', 'CRITICAL', 'MEDIUM', 'MAJOR', 'LOW', 'MINOR', 'INFO'];

function severityRank(severity: string | undefined): number {
  const index = severity === undefined ? -1 : SEVERITY_ORDER.indexOf(severity);
  return index === -1 ? SEVERITY_ORDER.length : index;
}

/** La métrica sin el prefijo `new_` (mismo detalle para código nuevo y total). */
function baseMetric(metricKey: string): string {
  return metricKey.startsWith('new_') ? metricKey.slice(4) : metricKey;
}

const ISSUE_QUALITY: Record<string, Quality> = {
  reliability_rating: 'RELIABILITY',
  security_rating: 'SECURITY',
};

async function fetchIssues(
  get: Get,
  projectKey: string,
  quality: Quality,
): Promise<{ items: Finding[]; total: number }> {
  const response = (await get('/api/issues/search', {
    components: projectKey,
    resolved: 'false',
    impactSoftwareQualities: quality,
    ps: String(PAGE_SIZE),
  })) as IssuesResponse;
  const items = response.issues
    .map((issue) => ({
      path: componentPath(projectKey, issue.component),
      line: issue.line,
      rule: issue.rule,
      severity:
        issue.impacts?.find((impact) => impact.softwareQuality === quality)?.severity ??
        issue.severity,
      message: issue.message,
    }))
    .sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  return { items, total: response.paging?.total ?? response.total ?? items.length };
}

async function fetchHotspots(
  get: Get,
  projectKey: string,
): Promise<{ items: Finding[]; total: number }> {
  const response = (await get('/api/hotspots/search', {
    project: projectKey,
    status: 'TO_REVIEW',
    ps: String(PAGE_SIZE),
  })) as HotspotsResponse;
  const items = response.hotspots.map((hotspot) => ({
    path: componentPath(projectKey, hotspot.component),
    line: hotspot.line,
    rule: hotspot.ruleKey,
    severity: hotspot.vulnerabilityProbability,
    message: hotspot.message,
  }));
  return { items, total: response.paging?.total ?? items.length };
}

async function fetchFiles(
  get: Get,
  projectKey: string,
  metric: 'coverage' | 'duplicated_lines_density',
): Promise<{ items: FileRow[]; total: number }> {
  const extraMetric = metric === 'coverage' ? 'uncovered_lines' : 'duplicated_lines';
  const response = (await get('/api/measures/component_tree', {
    component: projectKey,
    qualifiers: 'FIL',
    metricKeys: `${metric},${extraMetric}`,
    s: 'metric',
    metricSort: metric,
    metricSortFilter: 'withMeasuresOnly',
    asc: metric === 'coverage' ? 'true' : 'false',
    ps: String(PAGE_SIZE),
  })) as ComponentTreeResponse;
  const items = response.components
    .map((component) => {
      const value = component.measures.find((m) => m.metric === metric)?.value;
      const extra = component.measures.find((m) => m.metric === extraMetric)?.value;
      return {
        path: component.path ?? componentPath(projectKey, component.key),
        value: value ?? '',
        extra,
      };
    })
    // Solo los ficheros que empeoran la métrica.
    .filter((row) => (metric === 'coverage' ? Number(row.value) < 100 : Number(row.value) > 0));
  return { items, total: items.length };
}

async function fetchDebt(get: Get, projectKey: string): Promise<Detail> {
  const measures = (await get('/api/measures/component', {
    component: projectKey,
    metricKeys: 'sqale_debt_ratio,sqale_index',
  })) as MeasuresResponse;
  const value = (metric: string) =>
    measures.component.measures.find((m) => m.metric === metric)?.value;
  const issues = await fetchIssues(get, projectKey, 'MAINTAINABILITY');
  return {
    kind: 'debt',
    ratio: value('sqale_debt_ratio'),
    minutes: value('sqale_index'),
    ...issues,
  };
}

async function fetchDetail(
  get: Get,
  projectKey: string,
  metricKey: string,
): Promise<Detail | undefined> {
  const metric = baseMetric(metricKey);
  const quality = ISSUE_QUALITY[metric];
  if (quality !== undefined) {
    return { kind: 'findings', source: quality, ...(await fetchIssues(get, projectKey, quality)) };
  }
  switch (metric) {
    case 'security_hotspots_reviewed':
      return { kind: 'findings', source: 'HOTSPOT', ...(await fetchHotspots(get, projectKey)) };
    case 'sqale_rating':
      return fetchDebt(get, projectKey);
    case 'coverage':
    case 'duplicated_lines_density':
      return { kind: 'files', metric, ...(await fetchFiles(get, projectKey, metric)) };
    default:
      return undefined;
  }
}

/**
 * Reúne el informe del análisis identificado por `ceTaskId` (de
 * .scannerwork/report-task.txt). Sin tarea, el análisis no llegó a enviarse.
 */
export async function collectReport(options: {
  projectKey: string;
  ceTaskId: string | undefined;
  get: Get;
}): Promise<GateReport> {
  const { projectKey, ceTaskId, get } = options;
  if (ceTaskId === undefined) {
    return {
      status: 'analysis-failed',
      reason: 'el scanner no llegó a enviar el análisis (no hay .scannerwork/report-task.txt)',
    };
  }

  const { task } = (await get('/api/ce/task', { id: ceTaskId })) as CeTaskResponse;
  if (task.status !== 'SUCCESS' || task.analysisId === undefined) {
    const error = task.errorMessage === undefined ? '' : `: ${task.errorMessage}`;
    return {
      status: 'analysis-failed',
      reason: `la tarea de análisis ${ceTaskId} terminó en ${task.status}${error}`,
    };
  }

  const { projectStatus } = (await get('/api/qualitygates/project_status', {
    analysisId: task.analysisId,
  })) as ProjectStatusResponse;
  const failing = (projectStatus.conditions ?? []).filter((c) => c.status === 'ERROR');
  if (projectStatus.status !== 'ERROR' || failing.length === 0) {
    return { status: 'passed' };
  }

  const conditions: FailedCondition[] = [];
  for (const condition of failing) {
    conditions.push({ condition, detail: await fetchDetail(get, projectKey, condition.metricKey) });
  }
  return { status: 'failed', conditions };
}

/** Cliente GET con autenticación Basic contra `host`. */
export function createGet(options: {
  host: string;
  user: string;
  password: string;
  fetch: typeof fetch;
}): Get {
  const auth = `Basic ${Buffer.from(`${options.user}:${options.password}`).toString('base64')}`;
  return async (path, params) => {
    const url = new URL(path, options.host);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const response = await options.fetch(url, { headers: { Authorization: auth } });
    if (!response.ok) {
      throw new Error(`${path} respondió HTTP ${String(response.status)}`);
    }
    return (await response.json()) as unknown;
  };
}

// ---------------------------------------------------------------------------
// Formato
// ---------------------------------------------------------------------------

const METRIC_LABELS: Record<string, string> = {
  coverage: 'Cobertura',
  duplicated_lines_density: 'Líneas duplicadas',
  reliability_rating: 'Reliability rating',
  security_rating: 'Security rating',
  sqale_rating: 'Maintainability rating',
  security_hotspots_reviewed: 'Security hotspots revisados',
};

const PERCENT_METRICS = new Set([
  'coverage',
  'duplicated_lines_density',
  'security_hotspots_reviewed',
]);
const RATING_METRICS = new Set(['reliability_rating', 'security_rating', 'sqale_rating']);

function metricLabel(metricKey: string): string {
  const label = METRIC_LABELS[baseMetric(metricKey)] ?? metricKey;
  return metricKey.startsWith('new_') ? `${label} (código nuevo)` : label;
}

/** Valor legible: ratings como letra (1 = A) y porcentajes con %. */
function formatValue(metricKey: string, value: string | undefined): string {
  if (value === undefined || value === '') return '—';
  const metric = baseMetric(metricKey);
  if (RATING_METRICS.has(metric)) {
    const letter = 'ABCDE'[Math.round(Number(value)) - 1];
    return letter ?? value;
  }
  return PERCENT_METRICS.has(metric) ? `${value} %` : value;
}

function formatThreshold(condition: Condition): string {
  const value = formatValue(condition.metricKey, condition.errorThreshold);
  if (RATING_METRICS.has(baseMetric(condition.metricKey))) return `exige ${value} o mejor`;
  if (condition.comparator === 'LT') return `mínimo ${value}`;
  if (condition.comparator === 'GT') return `máximo ${value}`;
  return `umbral ${value}`;
}

function detailTitle(detail: Detail): string {
  switch (detail.kind) {
    case 'findings':
      return {
        RELIABILITY: 'Bugs abiertos (reliability)',
        SECURITY: 'Vulnerabilidades abiertas (security)',
        MAINTAINABILITY: 'Issues de maintainability',
        HOTSPOT: 'Security hotspots sin revisar',
      }[detail.source];
    case 'files':
      return detail.metric === 'coverage'
        ? 'Ficheros con menos cobertura'
        : 'Ficheros con más duplicación';
    case 'debt':
      return 'Issues de maintainability más graves';
  }
}

function location(finding: Finding): string {
  return finding.line === undefined ? finding.path : `${finding.path}:${String(finding.line)}`;
}

function findingLine(finding: Finding): string {
  const severity = finding.severity === undefined ? '' : ` [${finding.severity}]`;
  return `${location(finding)}  ${finding.rule}${severity}  ${finding.message}`;
}

function fileLine(detail: Extract<Detail, { kind: 'files' }>, row: FileRow): string {
  const extra =
    row.extra === undefined
      ? ''
      : detail.metric === 'coverage'
        ? ` (${row.extra} líneas sin cubrir)`
        : ` (${row.extra} líneas duplicadas)`;
  return `${row.path}  ${row.value} %${extra}`;
}

/** Líneas de detalle, recortadas a MAX_ROWS. */
function detailLines(detail: Detail): string[] {
  const lines: string[] = [];
  if (detail.kind === 'debt') {
    const ratio = detail.ratio === undefined ? '—' : `${detail.ratio} %`;
    const hours =
      detail.minutes === undefined ? '' : ` (${String(Math.round(Number(detail.minutes) / 60))} h)`;
    lines.push(`Ratio de deuda técnica: ${ratio}${hours}`);
  }
  const rows =
    detail.kind === 'files'
      ? detail.items.slice(0, MAX_ROWS).map((row) => fileLine(detail, row))
      : detail.items.slice(0, MAX_ROWS).map(findingLine);
  lines.push(...rows);
  const hidden = detail.total - rows.length;
  if (hidden > 0) lines.push(`… y ${String(hidden)} más`);
  if (detail.total === 0) lines.push('(SonarQube no ha devuelto ningún elemento)');
  return lines;
}

const ANALYSIS_FAILED_HINT = 'Revisa el log del scanner, más arriba, para ver el error.';
const PASSED_TEXT =
  'SonarQube: el quality gate está en verde; el scanner ha fallado por otro motivo. ' +
  ANALYSIS_FAILED_HINT;

/** Informe en texto plano para la consola. */
export function formatText(report: GateReport): string {
  if (report.status === 'analysis-failed') {
    return `SonarQube: el análisis falló antes de evaluar el quality gate: ${report.reason}.\n${ANALYSIS_FAILED_HINT}`;
  }
  if (report.status === 'passed') return PASSED_TEXT;

  const out = ['SonarQube: el quality gate ha fallado.', '', 'Condiciones que no se cumplen:'];
  for (const { condition } of report.conditions) {
    out.push(
      `  ✗ ${metricLabel(condition.metricKey)}: ${formatValue(condition.metricKey, condition.actualValue)} (${formatThreshold(condition)})`,
    );
  }
  for (const { condition, detail } of report.conditions) {
    if (detail === undefined) continue;
    out.push('', `${metricLabel(condition.metricKey)} — ${detailTitle(detail)}:`);
    out.push(...detailLines(detail).map((line) => `  ${line}`));
  }
  return out.join('\n');
}

function escapeData(value: string): string {
  return value.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
}

function escapeProperty(value: string): string {
  return escapeData(value).replaceAll(':', '%3A').replaceAll(',', '%2C');
}

const ANNOTATION_ORDER: (Quality | 'HOTSPOT')[] = [
  'RELIABILITY',
  'SECURITY',
  'HOTSPOT',
  'MAINTAINABILITY',
];

/** Comandos `::error` de GitHub Actions para los hallazgos con línea. */
export function formatAnnotations(report: GateReport, max = MAX_ANNOTATIONS): string[] {
  if (report.status !== 'failed') return [];
  const bySource = new Map<Quality | 'HOTSPOT', Finding[]>();
  for (const { detail } of report.conditions) {
    if (detail === undefined || detail.kind === 'files') continue;
    const source = detail.kind === 'debt' ? 'MAINTAINABILITY' : detail.source;
    bySource.set(source, [...(bySource.get(source) ?? []), ...detail.items]);
  }
  return ANNOTATION_ORDER.flatMap((source) => bySource.get(source) ?? [])
    .filter((finding) => finding.line !== undefined)
    .slice(0, max)
    .map(
      (finding) =>
        `::error file=${escapeProperty(finding.path)},line=${String(finding.line)},title=${escapeProperty(`SonarQube ${finding.rule}`)}::${escapeData(finding.message)}`,
    );
}

function escapeCell(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll(/\r?\n/g, ' ');
}

/** Resumen en Markdown para `$GITHUB_STEP_SUMMARY`. */
export function formatSummary(report: GateReport): string {
  if (report.status === 'analysis-failed') {
    return `## SonarQube: análisis fallido\n\nEl análisis falló antes de evaluar el quality gate: ${report.reason}.\n\n${ANALYSIS_FAILED_HINT}\n`;
  }
  if (report.status === 'passed') return `## SonarQube\n\n${PASSED_TEXT}\n`;

  const out = [
    '## SonarQube: quality gate fallido',
    '',
    '| Condición | Valor | Umbral |',
    '| --- | --- | --- |',
  ];
  for (const { condition } of report.conditions) {
    out.push(
      `| ${metricLabel(condition.metricKey)} | ${formatValue(condition.metricKey, condition.actualValue)} | ${formatThreshold(condition)} |`,
    );
  }
  for (const { condition, detail } of report.conditions) {
    if (detail === undefined) continue;
    out.push('', `### ${metricLabel(condition.metricKey)}: ${detailTitle(detail)}`, '');
    out.push(...detailLines(detail).map((line) => `- ${escapeCell(line)}`));
  }
  return `${out.join('\n')}\n`;
}
