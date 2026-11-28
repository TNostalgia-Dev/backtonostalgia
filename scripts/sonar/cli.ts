// node scripts/sonar/cli.ts — muestra por qué ha fallado el quality gate.
// Lo llama scripts/sonar-scan.sh cuando el scanner falla. Nunca cambia el
// resultado del análisis: si no puede generar el informe, avisa y sale con 0.
//
// Variables:
//   SONAR_HOST_URL        URL del servidor (por defecto http://localhost:9000)
//   SONAR_ADMIN_PASSWORD  contraseña de admin (ver scripts/sonar-setup.sh)
//   GITHUB_ACTIONS        en CI, añade anotaciones y el resumen del job
//   GITHUB_STEP_SUMMARY   fichero del resumen del job (lo define GitHub)
import { appendFile, readFile } from 'node:fs/promises';
import {
  collectReport,
  createGet,
  formatAnnotations,
  formatSummary,
  formatText,
  parseProperties,
} from './report.ts';

const root = new URL('../../', import.meta.url);

async function readOptional(path: string): Promise<string | undefined> {
  try {
    return await readFile(new URL(path, root), 'utf8');
  } catch {
    return undefined;
  }
}

try {
  const password = process.env.SONAR_ADMIN_PASSWORD;
  if (password === undefined || password === '') {
    throw new Error('falta SONAR_ADMIN_PASSWORD');
  }

  const properties = parseProperties((await readOptional('sonar-project.properties')) ?? '');
  const projectKey = properties['sonar.projectKey'];
  if (projectKey === undefined) {
    throw new Error('sonar-project.properties no define sonar.projectKey');
  }
  const task = await readOptional('.scannerwork/report-task.txt');
  const ceTaskId = task === undefined ? undefined : parseProperties(task).ceTaskId;

  const report = await collectReport({
    projectKey,
    ceTaskId,
    get: createGet({
      host: process.env.SONAR_HOST_URL ?? 'http://localhost:9000',
      user: 'admin',
      password,
      fetch,
    }),
  });

  console.log(`\n${formatText(report)}\n`);

  if (process.env.GITHUB_ACTIONS === 'true') {
    for (const annotation of formatAnnotations(report)) console.log(annotation);
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary !== undefined && summary !== '') await appendFile(summary, formatSummary(report));
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[sonar-report] No se pudo generar el informe del quality gate: ${message}`);
}
