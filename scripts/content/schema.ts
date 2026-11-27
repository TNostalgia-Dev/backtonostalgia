// Esquema y reglas del contenido diario (design.md, decisión 8).
//
// content/days/AAAA-MM-DD.json:
//   { "questions": [ { "prompt": "...", "answers": [ { "label": "...", "tier": "siempre" }, ... ] }, x3 ] }
//
// Reglas:
//   * el nombre del fichero es una fecha válida y los días son consecutivos
//     (el número del reto es la posición: el primer fichero es el #1);
//   * exactamente 3 preguntas, cada una con al menos 25 respuestas;
//   * exactamente una Reliquia por pregunta;
//   * sin respuestas repetidas en una pregunta tras normalizar;
//   * las etiquetas solo usan letras del español, dígitos, espacios y - ' . , &
//     para que la normalización del cliente y la del servidor coincidan.
import { z } from 'zod';
import { normalize } from '../../src/domain/normalize.ts';
import { TIERS } from '../../src/domain/tiers.ts';

export const MIN_ANSWERS = 25;
export const QUESTIONS_PER_DAY = 3;

const LABEL_PATTERN = /^[0-9A-Za-zÁÀÂÄáàâäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÖóòôöÚÙÛÜúùûüÑñ' .,&-]+$/;
const FILE_PATTERN = /^(\d{4}-\d{2}-\d{2})\.json$/;

const AnswerSchema = z.strictObject({
  label: z
    .string()
    .refine((label) => normalize(label) !== '', 'La respuesta está vacía')
    .refine((label) => LABEL_PATTERN.test(label), 'La respuesta tiene caracteres no permitidos')
    .refine((label) => label === label.trim(), 'La respuesta tiene espacios al inicio o al final'),
  tier: z.enum(TIERS),
});

const QuestionSchema = z
  .strictObject({
    prompt: z
      .string()
      .trim()
      .min(1, 'El enunciado está vacío')
      .max(120, 'El enunciado es demasiado largo'),
    answers: z
      .array(AnswerSchema)
      .min(MIN_ANSWERS, `Cada pregunta necesita al menos ${MIN_ANSWERS} respuestas`),
  })
  .superRefine((question, ctx) => {
    const reliquias = question.answers.filter((answer) => answer.tier === 'reliquia').length;
    if (reliquias !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['answers'],
        message: `Cada pregunta necesita exactamente una Reliquia y tiene ${reliquias}`,
      });
    }

    const seen = new Map<string, string>();
    question.answers.forEach((answer, index) => {
      const key = normalize(answer.label);
      const previous = seen.get(key);
      if (previous === undefined) {
        seen.set(key, answer.label);
      } else {
        ctx.addIssue({
          code: 'custom',
          path: ['answers', index, 'label'],
          message: `"${answer.label}" repite "${previous}" tras normalizar`,
        });
      }
    });
  });

export const DayContentSchema = z.strictObject({
  questions: z
    .array(QuestionSchema)
    .length(QUESTIONS_PER_DAY, `Cada día tiene exactamente ${QUESTIONS_PER_DAY} preguntas`),
});

export type DayContent = z.infer<typeof DayContentSchema>;

export interface ContentFile {
  name: string;
  data: unknown;
}

export interface ContentIssue {
  file: string;
  path: string;
  message: string;
}

export interface ValidDay {
  date: string;
  number: number;
  content: DayContent;
}

/** Fecha del fichero (AAAA-MM-DD) si el nombre es válido. */
export function dateFromFileName(name: string): string | null {
  const date = FILE_PATTERN.exec(name)?.[1];
  if (date === undefined) {
    return null;
  }
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date) ? date : null;
}

function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** Valida todos los días. Si no hay problemas, devuelve los días numerados. */
export function validateContent(files: readonly ContentFile[]): {
  issues: ContentIssue[];
  days: ValidDay[];
} {
  const issues: ContentIssue[] = [];
  const days: ValidDay[] = [];

  const dated = files
    .map((file) => ({ ...file, date: dateFromFileName(file.name) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const file of dated) {
    if (file.date === null) {
      issues.push({
        file: file.name,
        path: '',
        message: 'El nombre debe ser una fecha válida AAAA-MM-DD.json',
      });
      continue;
    }
    const result = DayContentSchema.safeParse(file.data);
    if (!result.success) {
      for (const issue of result.error.issues) {
        issues.push({ file: file.name, path: issue.path.join('.'), message: issue.message });
      }
      continue;
    }
    days.push({ date: file.date, number: 0, content: result.data });
  }

  days.forEach((day, index) => {
    day.number = index + 1;
    const previous = days[index - 1];
    if (previous !== undefined && day.date !== addDays(previous.date, 1)) {
      issues.push({
        file: `${day.date}.json`,
        path: '',
        message: `Falta el día ${addDays(previous.date, 1)}: los días deben ser consecutivos`,
      });
    }
  });

  return { issues, days: issues.length === 0 ? days : [] };
}
