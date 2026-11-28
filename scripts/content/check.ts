// pnpm content:check — valida content/days/*.json y falla si algo no cumple.
import { formatIssue, loadContent, printWarnings } from './load.ts';

const { issues, warnings, days } = await loadContent();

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
