// Esquema y reglas del contenido diario (design.md, decisión 8; cambio
// contenido-amplio-con-alias, design.md, decisión 5).
//
// content/days/AAAA-MM-DD.json, desde REWORKED_FROM:
//   { "questions": [
//       { "kind": "categoria", "prompt": "...",
//         "answers": [ { "label": "...", "tier": "siempre", "aliases": ["...", ...] }, ... ] },
//       { "kind": "cerrada", ... }, { "kind": "propiedad", ... } ] }
// Los días anteriores no llevan "kind" ni "aliases".
//
// Reglas:
//   * el nombre del fichero es una fecha válida y los días son consecutivos
//     (el número del reto es la posición: el primer fichero es el #1);
//   * exactamente 3 preguntas y exactamente una Reliquia por pregunta;
//   * mínimo de respuestas: 25 antes de EXPANDED_FROM, 50 hasta el día anterior
//     a REWORKED_FROM y, desde entonces, 300 en las preguntas "propiedad" y sin
//     mínimo en "categoria" y "cerrada";
//   * desde REWORKED_FROM, "kind" es obligatorio y el día sigue el orden
//     categoria, cerrada, propiedad (spec daily-content);
//   * cada forma (la principal y los alias), tras normalizar, es única en su
//     pregunta, y dos respuestas distintas no pueden ser la misma en singular
//     y en plural (el plural se declara como alias);
//   * las etiquetas y los alias solo usan letras del español, dígitos,
//     espacios y - ' . , & para que la normalización del cliente y la del
//     servidor coincidan.
//
// Avisos (no impiden cargar): formas casi iguales de respuestas distintas,
// plurales en -ces sin su singular como alias y, desde OBVIOUS_FROM, preguntas
// de lugar ("Cosas que hay en…") sin alguna palabra general, para revisarlos a
// mano (cambio alias-a-la-primera-y-respuestas-obvias, design.md, decisión 4).
import { z } from 'zod';
import { normalize } from '../../src/domain/normalize.ts';
import { TIERS } from '../../src/domain/tiers.ts';
import {
  editDistance,
  endsInCes,
  isSingularPluralPair,
  nearPairs,
  singularPluralPairs,
} from './similarity.ts';

/** Mínimo de respuestas por pregunta en los días anteriores a EXPANDED_FROM. */
export const MIN_ANSWERS_LEGACY = 25;
/** Mínimo de respuestas por pregunta desde EXPANDED_FROM hasta REWORKED_FROM. */
export const MIN_ANSWERS = 50;
/** Mínimo de respuestas de una pregunta "propiedad" desde REWORKED_FROM. */
export const MIN_ANSWERS_PROPIEDAD = 300;
/** Primer día con listas ampliadas: el siguiente al último jugado en dev y prod. */
export const EXPANDED_FROM = '2026-11-29';
/** Primer día con tipos de pregunta y alias (cambio contenido-amplio-con-alias). */
export const REWORKED_FROM = '2026-12-05';
/** Primer día con aviso de palabras generales (cambio alias-a-la-primera-y-respuestas-obvias). */
export const OBVIOUS_FROM = '2026-12-08';
export const QUESTIONS_PER_DAY = 3;
/** Tipos de pregunta, en el orden en que se juegan cada día. */
export const KINDS = ['categoria', 'cerrada', 'propiedad'] as const;

const LABEL_PATTERN = /^[0-9A-Za-zÁÀÂÄáàâäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÖóòôöÚÙÛÜúùûüÑñ' .,&-]+$/;
const FILE_PATTERN = /^(\d{4}-\d{2}-\d{2})\.json$/;

/**
 * Longitud máxima de una respuesta: la misma que acepta submit_answer y el
 * campo de respuesta. Una más larga no se podría acertar nunca.
 */
export const MAX_LABEL_LENGTH = 100;

function labelSchema(what: string) {
  return z
    .string()
    .max(MAX_LABEL_LENGTH, `${what} tiene más de ${String(MAX_LABEL_LENGTH)} caracteres`)
    .refine((label) => normalize(label) !== '', `${what} está vacía`)
    .refine((label) => LABEL_PATTERN.test(label), `${what} tiene caracteres no permitidos`)
    .refine((label) => label === label.trim(), `${what} tiene espacios al inicio o al final`);
}

const AnswerSchema = z.strictObject({
  label: labelSchema('La respuesta'),
  tier: z.enum(TIERS),
});

const ReworkedAnswerSchema = z.strictObject({
  label: labelSchema('La respuesta'),
  tier: z.enum(TIERS),
  aliases: z.array(labelSchema('El alias')).optional(),
});

const PromptSchema = z
  .string()
  .trim()
  .min(1, 'El enunciado está vacío')
  .max(120, 'El enunciado es demasiado largo');

function checkOneReliquia(answers: readonly { tier: string }[], ctx: z.RefinementCtx): void {
  const reliquias = answers.filter((answer) => answer.tier === 'reliquia').length;
  if (reliquias !== 1) {
    ctx.addIssue({
      code: 'custom',
      path: ['answers'],
      message: `Cada pregunta necesita exactamente una Reliquia y tiene ${String(reliquias)}`,
    });
  }
}

function questionSchema(minAnswers: number) {
  return z
    .strictObject({
      prompt: PromptSchema,
      answers: z
        .array(AnswerSchema)
        .min(minAnswers, `Cada pregunta necesita al menos ${String(minAnswers)} respuestas`),
    })
    .superRefine((question, ctx) => {
      checkOneReliquia(question.answers, ctx);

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

/** Una forma de una respuesta: la principal (alias === -1) o uno de sus alias. */
interface Form {
  key: string;
  text: string;
  answer: number;
  alias: number;
  main: string;
}

function formsOf(answers: readonly { label: string; aliases?: readonly string[] }[]): Form[] {
  return answers.flatMap((answer, index) => [
    {
      key: normalize(answer.label),
      text: answer.label,
      answer: index,
      alias: -1,
      main: answer.label,
    },
    ...(answer.aliases ?? []).map((alias, k) => ({
      key: normalize(alias),
      text: alias,
      answer: index,
      alias: k,
      main: answer.label,
    })),
  ]);
}

function formName(form: Form): string {
  return form.alias === -1 ? `"${form.text}"` : `"${form.text}" (alias de "${form.main}")`;
}

function formPath(form: Form): (string | number)[] {
  return form.alias === -1
    ? ['answers', form.answer, 'label']
    : ['answers', form.answer, 'aliases', form.alias];
}

const ReworkedQuestionSchema = z
  .strictObject({
    kind: z.enum(KINDS, { error: 'Falta el tipo de la pregunta: categoria, cerrada o propiedad' }),
    prompt: PromptSchema,
    answers: z.array(ReworkedAnswerSchema).min(1, 'La pregunta no tiene respuestas'),
  })
  .superRefine((question, ctx) => {
    checkOneReliquia(question.answers, ctx);

    if (question.kind === 'propiedad' && question.answers.length < MIN_ANSWERS_PROPIEDAD) {
      ctx.addIssue({
        code: 'custom',
        path: ['answers'],
        message: `Cada pregunta de propiedad necesita al menos ${String(MIN_ANSWERS_PROPIEDAD)} respuestas`,
      });
    }

    const forms = formsOf(question.answers);
    const owner = new Map<string, Form>();
    const unique: Form[] = [];
    for (const form of forms) {
      const previous = owner.get(form.key);
      if (previous === undefined) {
        owner.set(form.key, form);
        unique.push(form);
        continue;
      }
      ctx.addIssue({
        code: 'custom',
        path: formPath(form),
        message:
          previous.answer === form.answer
            ? `${formName(form)} repite ${formName(previous)} tras normalizar`
            : `${formName(form)} repite ${formName(previous)} tras normalizar: son dos respuestas con la misma forma`,
      });
    }

    for (const [i, j] of singularPluralPairs(unique.map((form) => form.key))) {
      const first = unique[i];
      const second = unique[j];
      if (first === undefined || second === undefined || first.answer === second.answer) {
        continue;
      }
      ctx.addIssue({
        code: 'custom',
        path: formPath(second),
        message: `${formName(second)} y ${formName(first)} son la misma respuesta en singular y en plural: declara una como alias de la otra`,
      });
    }
  });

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

const ReworkedDayContentSchema = z
  .strictObject({
    questions: z
      .array(ReworkedQuestionSchema)
      .length(
        QUESTIONS_PER_DAY,
        `Cada día tiene exactamente ${String(QUESTIONS_PER_DAY)} preguntas`,
      ),
  })
  .superRefine((day, ctx) => {
    const kinds = day.questions.map((question) => question.kind);
    if (kinds.some((kind, i) => kind !== KINDS[i])) {
      ctx.addIssue({
        code: 'custom',
        path: ['questions'],
        message: `Las preguntas del día deben ir en este orden de tipos: ${KINDS.join(', ')}`,
      });
    }
  });

export const DayContentSchema = dayContentSchema(MIN_ANSWERS);
const LegacyDayContentSchema = dayContentSchema(MIN_ANSWERS_LEGACY);

export type DayContent =
  z.infer<typeof DayContentSchema> | z.infer<typeof ReworkedDayContentSchema>;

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
  /** Primer día con tipos de pregunta y alias (por defecto REWORKED_FROM). */
  reworkedFrom?: string;
  /** Primer día con aviso de palabras generales (por defecto OBVIOUS_FROM). */
  obviousFrom?: string;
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

/** Enunciados de las preguntas de lugar, normalizados. */
const PLACE_PROMPT = 'cosas que hay en ';

/**
 * Palabras generales que una pregunta de lugar debería aceptar, con las formas
 * normalizadas que cuentan para cada una.
 */
export const GENERAL_WORDS: readonly (readonly [string, readonly string[]])[] = [
  ['personas', ['persona', 'personas', 'gente']],
  ['trabajadores', ['trabajador', 'trabajadores', 'empleado', 'empleados', 'personal']],
  ['tienda', ['tienda', 'tiendas']],
  ['comida', ['comida', 'comidas']],
  ['bebida', ['bebida', 'bebidas']],
  ['seguridad', ['seguridad']],
  ['baño', ['baño', 'baños', 'aseo', 'aseos', 'servicios', 'lavabo', 'lavabos']],
  ['luz', ['luz', 'luces']],
];

/** Avisos de una pregunta de lugar por cada palabra general que no acepta. */
function generalWordWarnings(
  file: string,
  q: number,
  question: { prompt: string; answers: readonly { label: string; aliases?: readonly string[] }[] },
): ContentIssue[] {
  if (!normalize(question.prompt).startsWith(PLACE_PROMPT)) {
    return [];
  }
  const keys = new Set(formsOf(question.answers).map((form) => form.key));
  return GENERAL_WORDS.filter(([, forms]) => !forms.some((form) => keys.has(form))).map(
    ([word]) => ({
      file,
      path: `questions.${String(q)}`,
      message: `"${question.prompt}" no acepta ninguna forma de la palabra general "${word}": añádela si encaja en el lugar`,
    }),
  );
}

/** Texto de las parejas de formas que un aviso agrupado no cita. */
function morePairs(count: number): string {
  if (count === 0) {
    return '';
  }
  return count === 1 ? ', y 1 pareja de formas más' : `, y ${String(count)} parejas de formas más`;
}

/**
 * Avisos de revisión de un día válido: formas casi iguales de respuestas
 * distintas, uno por pareja de respuestas, que cita su pareja de formas más
 * parecida (sin contar las parejas singular/plural, que ya son un error),
 * plurales en -ces sin su singular como alias y, si checkGeneralWords, las
 * palabras generales que faltan en las preguntas de lugar de tipo propiedad.
 */
function reviewWarnings(
  file: string,
  content: DayContent,
  checkGeneralWords: boolean,
): ContentIssue[] {
  const warnings: ContentIssue[] = [];
  content.questions.forEach((question, q) => {
    if (checkGeneralWords && 'kind' in question && question.kind === 'propiedad') {
      warnings.push(...generalWordWarnings(file, q, question));
    }
    const answers: readonly { label: string; aliases?: readonly string[] }[] = question.answers;
    const forms = formsOf(answers);
    const keys = forms.map((form) => form.key);
    const path = (form: Form) => `questions.${String(q)}.${formPath(form).join('.')}`;

    // Parejas de formas por pareja de respuestas, en orden de aparición: se
    // cita la de menor distancia y, a igualdad, la primera.
    const byAnswers = new Map<
      string,
      { first: Form; second: Form; distance: number; count: number }
    >();
    for (const [i, j] of nearPairs(keys)) {
      const first = forms[i];
      const second = forms[j];
      if (
        first === undefined ||
        second === undefined ||
        first.answer === second.answer ||
        isSingularPluralPair(first.key, second.key)
      ) {
        continue;
      }
      const id = `${String(Math.min(first.answer, second.answer))}-${String(Math.max(first.answer, second.answer))}`;
      const distance = editDistance(first.key, second.key);
      const group = byAnswers.get(id);
      if (group === undefined) {
        byAnswers.set(id, { first, second, distance, count: 1 });
      } else {
        group.count++;
        if (distance < group.distance) {
          Object.assign(group, { first, second, distance });
        }
      }
    }
    for (const { first, second, count } of byAnswers.values()) {
      warnings.push({
        file,
        path: path(second),
        message: `${formName(second)} se parece mucho a ${formName(first)}${morePairs(count - 1)}: comprueba que son respuestas distintas`,
      });
    }

    forms.forEach((form) => {
      if (form.alias !== -1 || !endsInCes(form.key)) {
        return;
      }
      const hasSingular = forms.some(
        (other) =>
          other.answer === form.answer &&
          other.alias !== -1 &&
          isSingularPluralPair(other.key, form.key),
      );
      if (!hasSingular) {
        warnings.push({
          file,
          path: path(form),
          message: `"${form.text}" es un plural en -ces: la sugerencia no ayuda a quien escriba el singular`,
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
  {
    expandedFrom = EXPANDED_FROM,
    reworkedFrom = REWORKED_FROM,
    obviousFrom = OBVIOUS_FROM,
  }: ValidateOptions = {},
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
    const schema =
      file.date >= reworkedFrom
        ? ReworkedDayContentSchema
        : file.date >= expandedFrom
          ? DayContentSchema
          : LegacyDayContentSchema;
    const result = schema.safeParse(file.data);
    if (!result.success) {
      for (const issue of result.error.issues) {
        issues.push({ file: file.name, path: issue.path.join('.'), message: issue.message });
      }
      continue;
    }
    warnings.push(...reviewWarnings(file.name, result.data, file.date >= obviousFrom));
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
