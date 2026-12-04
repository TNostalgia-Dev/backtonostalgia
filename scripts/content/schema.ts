// Esquema y reglas del contenido diario (design.md, decisión 8).
//
// content/days/AAAA-MM-DD.json:
//   { "questions": [ { "prompt": "...", "answers": [ { "label": "...", "tier": "siempre" }, ... ] }, x3 ] }
//
// Reglas:
//   * el nombre del fichero es una fecha válida y los días son consecutivos
//     (el número del reto es la posición: el primer fichero es el #1);
//   * exactamente 3 preguntas, cada una con al menos 50 respuestas desde
//     EXPANDED_FROM (los días anteriores, ya jugados y congelados, al menos 25);
//   * exactamente una Reliquia por pregunta;
//   * sin respuestas repetidas en una pregunta tras normalizar, ni la misma
//     respuesta en singular y en plural;
//   * las etiquetas solo usan letras del español, dígitos, espacios y - ' . , &
//     para que la normalización del cliente y la del servidor coincidan.
//
// Avisos (no impiden cargar): respuestas casi iguales y plurales en -ces, para
// revisarlos a mano.
import { z } from 'zod';
import { normalize } from '../../src/domain/normalize.ts';
import { TIERS } from '../../src/domain/tiers.ts';
import { editDistance, endsInCes, isSingularPluralPair } from './similarity.ts';

/** Mínimo de respuestas por pregunta en los días anteriores a EXPANDED_FROM. */
export const MIN_ANSWERS_LEGACY = 25;
/** Mínimo de respuestas por pregunta desde EXPANDED_FROM. */
export const MIN_ANSWERS = 50;
/** Primer día con listas ampliadas: el siguiente al último jugado en dev y prod. */
export const EXPANDED_FROM = '2026-11-29';
export const QUESTIONS_PER_DAY = 3;

/**
 * Distancia de edición máxima para avisar de dos respuestas casi iguales: la
 * misma que usa suggest_answer (≤1 hasta 5 caracteres, ≤2 a partir de ahí),
 * para señalar justo los pares en que la sugerencia podría confundirse.
 */
function nearDistance(a: string, b: string): number {
  return Math.min([...a].length, [...b].length) <= 5 ? 1 : 2;
}

const LABEL_PATTERN = /^[0-9A-Za-zÁÀÂÄáàâäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÖóòôöÚÙÛÜúùûüÑñ' .,&-]+$/;
const FILE_PATTERN = /^(\d{4}-\d{2}-\d{2})\.json$/;

/**
 * Longitud máxima de una respuesta: la misma que acepta submit_answer y el
 * campo de respuesta. Una más larga no se podría acertar nunca.
 */
export const MAX_LABEL_LENGTH = 100;

const AnswerSchema = z.strictObject({
  label: z
    .string()
    .max(MAX_LABEL_LENGTH, `La respuesta tiene más de ${String(MAX_LABEL_LENGTH)} caracteres`)
    .refine((label) => normalize(label) !== '', 'La respuesta está vacía')
    .refine((label) => LABEL_PATTERN.test(label), 'La respuesta tiene caracteres no permitidos')
    .refine((label) => label === label.trim(), 'La respuesta tiene espacios al inicio o al final'),
  tier: z.enum(TIERS),
});

function questionSchema(minAnswers: number) {
  return z
    .strictObject({
      prompt: z
        .string()
        .trim()
        .min(1, 'El enunciado está vacío')
        .max(120, 'El enunciado es demasiado largo'),
      answers: z
        .array(AnswerSchema)
        .min(minAnswers, `Cada pregunta necesita al menos ${String(minAnswers)} respuestas`),
    })
    .superRefine((question, ctx) => {
      const reliquias = question.answers.filter((answer) => answer.tier === 'reliquia').length;
      if (reliquias !== 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['answers'],
          message: `Cada pregunta necesita exactamente una Reliquia y tiene ${String(reliquias)}`,
        });
      }

      const seen = new Map<string, string>();
      question.answers.forEach((answer, index) => {
        const key = normalize(answer.label);
        const previous = seen.get(key);
        if (previous !== undefined) {
          ctx.addIssue({
            code: 'custom',
            path: ['answers', index, 'label'],
            message: `"${answer.label}" repite "${previous}" tras normalizar`,
          });
          return;
        }
        for (const [otherKey, otherLabel] of seen) {
          if (isSingularPluralPair(key, otherKey)) {
            ctx.addIssue({
              code: 'custom',
              path: ['answers', index, 'label'],
              message: `"${answer.label}" y "${otherLabel}" son la misma respuesta en singular y en plural: deja solo una`,
            });
          }
        }
        seen.set(key, answer.label);
      });
    });
}

function dayContentSchema(minAnswers: number) {
  return z.strictObject({
    questions: z
      .array(questionSchema(minAnswers))
      .length(
        QUESTIONS_PER_DAY,
        `Cada día tiene exactamente ${String(QUESTIONS_PER_DAY)} preguntas`,
      ),
  });
}

export const DayContentSchema = dayContentSchema(MIN_ANSWERS);
const LegacyDayContentSchema = dayContentSchema(MIN_ANSWERS_LEGACY);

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

export interface ValidateOptions {
  /** Primer día que exige MIN_ANSWERS (por defecto EXPANDED_FROM). */
  expandedFrom?: string;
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

/** Avisos de revisión de un día válido: casi iguales y plurales en -ces. */
function reviewWarnings(file: string, content: DayContent): ContentIssue[] {
  const warnings: ContentIssue[] = [];
  content.questions.forEach((question, q) => {
    const keys = question.answers.map((answer) => normalize(answer.label));
    question.answers.forEach((answer, i) => {
      const key = keys[i] ?? '';
      for (let j = i + 1; j < keys.length; j++) {
        const other = keys[j] ?? '';
        if (isSingularPluralPair(key, other)) {
          continue;
        }
        const distance = editDistance(key, other);
        if (distance > 0 && distance <= nearDistance(key, other)) {
          warnings.push({
            file,
            path: `questions.${String(q)}.answers.${String(j)}.label`,
            message: `"${question.answers[j]?.label ?? ''}" se parece mucho a "${answer.label}": comprueba que son respuestas distintas`,
          });
        }
      }
      if (endsInCes(key)) {
        warnings.push({
          file,
          path: `questions.${String(q)}.answers.${String(i)}.label`,
          message: `"${answer.label}" es un plural en -ces: la sugerencia no ayuda a quien escriba el singular`,
        });
      }
    });
  });
  return warnings;
}

/**
 * Valida todos los días. Si no hay problemas, devuelve los días numerados. Los
 * avisos se devuelven siempre y no cuentan como problemas.
 */
export function validateContent(
  files: readonly ContentFile[],
  { expandedFrom = EXPANDED_FROM }: ValidateOptions = {},
): {
  issues: ContentIssue[];
  warnings: ContentIssue[];
  days: ValidDay[];
} {
  const issues: ContentIssue[] = [];
  const warnings: ContentIssue[] = [];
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
    const schema = file.date >= expandedFrom ? DayContentSchema : LegacyDayContentSchema;
    const result = schema.safeParse(file.data);
    if (!result.success) {
      for (const issue of result.error.issues) {
        issues.push({ file: file.name, path: issue.path.join('.'), message: issue.message });
      }
      continue;
    }
    warnings.push(...reviewWarnings(file.name, result.data));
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

  return { issues, warnings, days: issues.length === 0 ? days : [] };
}
