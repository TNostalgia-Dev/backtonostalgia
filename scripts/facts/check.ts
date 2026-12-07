// pnpm content:facts:check [--dir <carpeta>] [--complete] — valida los hechos
// del año y falla si algo no cumple (spec year-facts). Con --complete exige
// además al menos un hecho revisado en cada año de 1800 a 2026, como la carga
// en dev y en prod. La carpeta sale de --dir, de BN_FACTS_DIR o, por defecto,
// del repositorio privado clonado junto a este (load.ts).
import { parseArgs } from 'node:util';
import { FactsDirMissing, formatIssue, loadFacts, printWarnings, resolveFactsDir } from './load.ts';
import { isReviewed } from './schema.ts';

const { values } = parseArgs({
  options: { dir: { type: 'string' }, complete: { type: 'boolean', default: false } },
});

let loaded;
try {
  loaded = await loadFacts(resolveFactsDir(values.dir), { requireComplete: values.complete });
} catch (error) {
  if (error instanceof FactsDirMissing) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  }
  throw error;
}
const { issues, warnings, years } = loaded;

printWarnings(warnings);

if (issues.length > 0) {
  console.error(`Hechos no válidos (${String(issues.length)} problemas):`);
  for (const issue of issues) {
    console.error(`  ✗ ${formatIssue(issue)}`);
  }
  process.exit(1);
}

const facts = years.flatMap((year) => year.facts);
const done = facts.filter(isReviewed).length;
const illustrated = facts.filter((fact) => fact.image === null).length;
console.log(
  `✓ ${String(years.length)} años válidos, ${String(facts.length)} hechos ` +
    `(${String(done)} revisados, ${String(facts.length - done)} pendientes, ${String(illustrated)} con ilustración)`,
);
