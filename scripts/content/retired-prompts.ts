// node scripts/content/retired-prompts.ts — regenera retired-prompts.json con
// las huellas de todas las preguntas que hubo en content/days/*.json en
// cualquier commit del historial (todas las ramas, todas las versiones de cada
// fichero). Solo hace falta volver a ejecutarlo si se publica contenido por
// error en el repositorio.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { promptFingerprint, promptsOf, RETIRED_PROMPTS_FILE } from './retired.ts';

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const commits = git('log', '--all', '--format=%H', '--', 'content/days')
  .split('\n')
  .filter(Boolean);
const versions = new Set<string>();
for (const commit of commits) {
  const files = git('ls-tree', '-r', '--name-only', commit, '--', 'content/days')
    .split('\n')
    .filter((file) => file.endsWith('.json'));
  for (const file of files) {
    versions.add(`${commit}:${file}`);
  }
}

const fingerprints = new Set<string>();
let prompts = 0;
for (const version of versions) {
  let data: unknown;
  try {
    data = JSON.parse(git('show', version));
  } catch {
    continue;
  }
  for (const { prompt } of promptsOf(data)) {
    prompts += 1;
    fingerprints.add(promptFingerprint(prompt));
  }
}

const sorted = [...fingerprints].sort();
await writeFile(RETIRED_PROMPTS_FILE, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
console.log(
  `✓ ${String(sorted.length)} huellas de ${String(prompts)} preguntas en ` +
    `${String(versions.size)} versiones de ${String(commits.length)} commits → ${RETIRED_PROMPTS_FILE}`,
);
