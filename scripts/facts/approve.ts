// pnpm content:facts:approve --year AAAA --ids AAAA-NN,AAAA-NN [--dir <carpeta>]
//
// Aprobación del agente (spec year-facts, "Revisión antes de publicar"; cambio
// ampliar-hechos-por-ano, design.md, decisión 4). Úsalo solo con los hechos
// que hayas comprobado según years/CRITERIOS.md del repositorio del contenido:
// dato y año en la fuente, enlace, imagen mirada y que corresponde, licencia.
// Valida el año y los enlaces de esos hechos; si algo falla, no aprueba ninguno.
import { parseArgs } from 'node:util';
import { ApprovalFailure, approveFacts, parseIds } from './approval.ts';
import {
  createHttpFetcher,
  createStatusChecker,
  DEFAULT_USER_AGENT,
  USER_AGENT_ENV,
} from './http.ts';
import { printWarnings, resolveFactsDir } from './load.ts';

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    dir: { type: 'string' },
    year: { type: 'string' },
    ids: { type: 'string' },
  },
});

if (values.year === undefined || !/^[0-9]{4}$/.test(values.year)) {
  fail('Uso: pnpm content:facts:approve --year AAAA --ids AAAA-NN,AAAA-NN');
}
const year = Number(values.year);
const userAgent = process.env[USER_AGENT_ENV] ?? DEFAULT_USER_AGENT;
const wikimedia = createHttpFetcher({ userAgent, delayMs: 500 });
const checker = {
  getJson: (url: string) => wikimedia.getJson(url),
  getStatus: createStatusChecker({ userAgent, delayMs: 500 }),
};

try {
  const ids = parseIds(values.ids ?? '', year);
  const result = await approveFacts(resolveFactsDir(values.dir), year, ids, checker);
  printWarnings(result.warnings);
  const already =
    result.alreadyReviewed.length > 0
      ? ` · ya estaban aprobados: ${result.alreadyReviewed.join(', ')}`
      : '';
  console.log(`✓ ${String(year)}: aprobados ${String(result.approved.length)}${already}`);
} catch (error) {
  if (error instanceof ApprovalFailure) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
