// pnpm content:check [--dir <carpeta>] — valida los días del contenido y falla
// si algo no cumple. La carpeta sale de --dir, de BN_CONTENT_DIR o, por
// defecto, del repositorio privado clonado junto a este (load.ts).
import { parseArgs } from 'node:util';
import {
  ContentDirMissing,
  formatIssue,
  loadContent,
  printWarnings,
  resolveContentDir,
} from './load.ts';

const { values } = parseArgs({ options: { dir: { type: 'string' } } });

let loaded;
try {
  loaded = await loadContent(resolveContentDir(values.dir));
} catch (error) {
  if (error instanceof ContentDirMissing) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  }
  throw error;
}
const { issues, warnings, days } = loaded;

printWarnings(warnings);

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
