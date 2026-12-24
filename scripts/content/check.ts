// pnpm content:check [--dir <carpeta>] [--todos] — valida los días del
// contenido y falla si algo no cumple. La carpeta sale de --dir, de
// BN_CONTENT_DIR o, por defecto, del repositorio privado clonado junto a este
// (load.ts). Los errores se comprueban en todos los días; los avisos se
// muestran solo de los días posteriores al día de juego en curso, salvo con
// --todos. También falla si un día no jugado está citado en el repositorio
// público (publicCitations.ts).
import { parseArgs } from 'node:util';
import {
  ContentDirMissing,
  formatIssue,
  gameDayAt,
  loadContent,
  printWarnings,
  resolveContentDir,
} from './load.ts';
import { findPublicCitations, PublicFilesUnavailable } from './publicCitations.ts';

const { values } = parseArgs({
  options: { dir: { type: 'string' }, todos: { type: 'boolean', default: false } },
});

const today = gameDayAt(new Date());
let loaded;
let citations;
try {
  loaded = await loadContent(resolveContentDir(values.dir));
  citations = await findPublicCitations(loaded.days, today);
} catch (error) {
  if (error instanceof ContentDirMissing || error instanceof PublicFilesUnavailable) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  }
  throw error;
}
const { warnings, days } = loaded;
const issues = [...loaded.issues, ...citations];

printWarnings(warnings, { since: values.todos ? null : today });

if (issues.length > 0) {
  console.error(`Contenido no válido (${String(issues.length)} problemas):`);
  for (const issue of issues) {
    console.error(`  ✗ ${formatIssue(issue)}`);
  }
  process.exit(1);
}

const answers = days.reduce(
  (total, day) => total + day.content.questions.reduce((sum, q) => sum + q.answers.length, 0),
  0,
);
const range = days.length === 0 ? '' : ` (${days[0]?.date ?? ''} → ${days.at(-1)?.date ?? ''})`;
console.log(
  `✓ ${String(days.length)} días válidos${range}, ${String(days.length * 3)} preguntas, ${String(answers)} respuestas`,
);
