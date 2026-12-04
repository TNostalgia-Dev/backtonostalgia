import { describe, expect, it } from 'vitest';
import {
  dateFromFileName,
  MAX_LABEL_LENGTH,
  MIN_ANSWERS,
  MIN_ANSWERS_LEGACY,
  validateContent,
  type ContentFile,
} from './schema.ts';

/** Respuesta sin validar: el nivel puede ser cualquier texto. */
interface RawAnswer {
  label: string;
  tier: string;
}

/** Pregunta válida en un día ampliado: 50 respuestas con una única Reliquia. */
function question(overrides: { prompt?: string; answers?: RawAnswer[] } = {}) {
  const answers: RawAnswer[] = Array.from({ length: MIN_ANSWERS - 1 }, (_, i) => ({
    label: `Respuesta ${String(i + 1)}`,
    tier: i % 2 === 0 ? 'siempre' : 'vintage',
  }));
  answers.push({ label: 'Dedal', tier: 'reliquia' });
  return { prompt: 'Cosas que puedes llevar en el bolsillo', answers, ...overrides };
}

function day(
  name: string,
  data: unknown = { questions: [question(), question(), question()] },
): ContentFile {
  return { name, data };
}

function messages(files: ContentFile[]): string[] {
  return validateContent(files).issues.map((issue) => issue.message);
}

describe('validateContent', () => {
  it('acepta días válidos y los numera desde el primero', () => {
    const result = validateContent([day('2030-03-12.json'), day('2030-03-11.json')]);
    expect(result.issues).toEqual([]);
    expect(result.days.map((d) => [d.date, d.number])).toEqual([
      ['2030-03-11', 1],
      ['2030-03-12', 2],
    ]);
  });

  it('rechaza un nombre de fichero que no es una fecha', () => {
    expect(messages([day('dia-1.json')])).toEqual([
      'El nombre debe ser una fecha válida AAAA-MM-DD.json',
    ]);
    expect(messages([day('2030-02-30.json')])).toEqual([
      'El nombre debe ser una fecha válida AAAA-MM-DD.json',
    ]);
  });

  it('rechaza días no consecutivos', () => {
    expect(messages([day('2030-03-11.json'), day('2030-03-13.json')])).toEqual([
      'Falta el día 2030-03-12: los días deben ser consecutivos',
    ]);
  });

  it('exige exactamente 3 preguntas', () => {
    expect(messages([day('2030-03-11.json', { questions: [question(), question()] })])).toEqual([
      'Cada día tiene exactamente 3 preguntas',
    ]);
  });

  it('exige al menos 50 respuestas por pregunta desde la fecha de ampliación', () => {
    const short = question();
    short.answers = short.answers.slice(1);
    expect(short.answers).toHaveLength(MIN_ANSWERS - 1);
    expect(
      messages([day('2030-03-11.json', { questions: [short, question(), question()] })]),
    ).toEqual(['Cada pregunta necesita al menos 50 respuestas']);
    expect(question().answers).toHaveLength(MIN_ANSWERS);
  });

  it('mantiene el mínimo de 25 en los días anteriores a la fecha de ampliación', () => {
    const legacy = question();
    legacy.answers = legacy.answers.slice(-26);
    const short = question();
    short.answers = short.answers.slice(-(MIN_ANSWERS_LEGACY - 1));
    const options = { expandedFrom: '2030-03-12' };

    expect(
      validateContent(
        [day('2030-03-11.json', { questions: [legacy, legacy, legacy] }), day('2030-03-12.json')],
        options,
      ).issues,
    ).toEqual([]);
    expect(
      validateContent(
        [day('2030-03-11.json', { questions: [short, legacy, legacy] })],
        options,
      ).issues.map((issue) => issue.message),
    ).toEqual(['Cada pregunta necesita al menos 25 respuestas']);
    expect(
      validateContent([day('2030-03-12.json', { questions: [legacy, legacy, legacy] })], options)
        .issues,
    ).toHaveLength(3);
  });

  it.each([
    ['Moneda', 'Monedas'],
    ['Gafas de sol', 'Gafa de sol'],
    ['Lápiz', 'Lápices'],
  ])('rechaza %j y %j en la misma pregunta', (first, second) => {
    const pair = question();
    pair.answers = [
      ...pair.answers,
      { label: first, tier: 'siempre' },
      { label: second, tier: 'retro' },
    ];
    const result = validateContent([
      day('2030-03-11.json', { questions: [pair, question(), question()] }),
    ]);
    expect(result.issues).toEqual([
      {
        file: '2030-03-11.json',
        path: 'questions.0.answers.51.label',
        message: `"${second}" y "${first}" son la misma respuesta en singular y en plural: deja solo una`,
      },
    ]);
  });

  it('acepta palabras distintas parecidas y avisa de ellas', () => {
    const similar = question();
    similar.answers = [
      ...similar.answers,
      { label: 'Gato', tier: 'siempre' },
      { label: 'Pato', tier: 'retro' },
    ];
    const result = validateContent([
      day('2030-03-11.json', { questions: [similar, question(), question()] }),
    ]);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toContainEqual({
      file: '2030-03-11.json',
      path: 'questions.0.answers.51.label',
      message: '"Pato" se parece mucho a "Gato": comprueba que son respuestas distintas',
    });
  });

  it('ajusta el umbral de casi iguales a la longitud, como la sugerencia', () => {
    const pairs = question();
    pairs.answers = [
      ...pairs.answers,
      { label: 'Vaca', tier: 'siempre' },
      { label: 'Oca', tier: 'retro' },
      { label: 'Carnero', tier: 'vintage' },
      { label: 'Cordero', tier: 'retro' },
    ];
    const result = validateContent([
      day('2030-03-11.json', { questions: [pairs, question(), question()] }),
    ]);
    const messages = result.warnings.map((warning) => warning.message);
    expect(result.issues).toEqual([]);
    expect(messages).not.toContain(
      '"Oca" se parece mucho a "Vaca": comprueba que son respuestas distintas',
    );
    expect(messages).toContain(
      '"Cordero" se parece mucho a "Carnero": comprueba que son respuestas distintas',
    );
  });

  it('avisa de los plurales en -ces', () => {
    const ces = question();
    ces.answers = [...ces.answers, { label: 'Peces', tier: 'ayer' }];
    const result = validateContent([
      day('2030-03-11.json', { questions: [ces, question(), question()] }),
    ]);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toContainEqual({
      file: '2030-03-11.json',
      path: 'questions.0.answers.50.label',
      message: '"Peces" es un plural en -ces: la sugerencia no ayuda a quien escriba el singular',
    });
  });

  it('no avisa de respuestas claramente distintas', () => {
    const distinct = question({
      answers: [
        ...['Móvil', 'Llaves', 'Cartera', 'Pañuelo'].map((label) => ({ label, tier: 'siempre' })),
        // Una letra distinta repetida 3 o 7 veces: cualquier par está a 3 o más
        // ediciones, y ninguna pasa del máximo de caracteres.
        ...Array.from({ length: MIN_ANSWERS - 5 }, (_, i) => ({
          label: `Objeto ${String.fromCodePoint(97 + (i % 26)).repeat(i < 26 ? 3 : 7)}`,
          tier: 'vintage',
        })),
        { label: 'Dedal', tier: 'reliquia' },
      ],
    });
    const result = validateContent([
      day('2030-03-11.json', { questions: [distinct, distinct, distinct] }),
    ]);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('exige exactamente una Reliquia por pregunta', () => {
    const none = question();
    none.answers = none.answers.map((a) => ({
      ...a,
      tier: a.tier === 'reliquia' ? 'retro' : a.tier,
    }));
    const two = question();
    two.answers = [...two.answers, { label: 'Brújula', tier: 'reliquia' }];
    expect(messages([day('2030-03-11.json', { questions: [none, two, question()] })])).toEqual([
      'Cada pregunta necesita exactamente una Reliquia y tiene 0',
      'Cada pregunta necesita exactamente una Reliquia y tiene 2',
    ]);
  });

  it('rechaza respuestas repetidas tras normalizar', () => {
    const repeated = question();
    repeated.answers = [
      ...repeated.answers,
      { label: 'Móvil', tier: 'siempre' },
      { label: 'MOVIL', tier: 'ayer' },
    ];
    const result = validateContent([
      day('2030-03-11.json', { questions: [repeated, question(), question()] }),
    ]);
    expect(result.issues).toEqual([
      {
        file: '2030-03-11.json',
        path: 'questions.0.answers.51.label',
        message: '"MOVIL" repite "Móvil" tras normalizar',
      },
    ]);
  });

  it('rechaza un nivel de rareza desconocido', () => {
    const unknown = question();
    unknown.answers = [...unknown.answers, { label: 'Llave', tier: 'legendaria' }];
    const result = validateContent([
      day('2030-03-11.json', { questions: [unknown, question(), question()] }),
    ]);
    expect(result.issues.map((issue) => issue.path)).toEqual(['questions.0.answers.50.tier']);
  });

  it.each([
    ['   ', 'La respuesta está vacía'],
    ['Móvil 📱', 'La respuesta tiene caracteres no permitidos'],
    [' Móvil', 'La respuesta tiene espacios al inicio o al final'],
  ])('rechaza la etiqueta %j', (label, message) => {
    const bad = question();
    bad.answers = [...bad.answers, { label, tier: 'siempre' }];
    expect(
      messages([day('2030-03-11.json', { questions: [bad, question(), question()] })]),
    ).toContain(message);
  });

  it('acepta respuestas de hasta 100 caracteres y rechaza las más largas', () => {
    const withLabel = (label: string) => {
      const answers = question().answers;
      answers[0] = { label, tier: 'siempre' };
      return day('2030-03-11.json', {
        questions: [question({ answers }), question(), question()],
      });
    };
    expect(MAX_LABEL_LENGTH).toBe(100);
    expect(messages([withLabel('a'.repeat(100))])).toEqual([]);
    const { issues } = validateContent([withLabel('a'.repeat(101))]);
    expect(issues).toEqual([
      {
        file: '2030-03-11.json',
        path: 'questions.0.answers.0.label',
        message: 'La respuesta tiene más de 100 caracteres',
      },
    ]);
  });

  it('rechaza un enunciado vacío', () => {
    expect(
      messages([
        day('2030-03-11.json', { questions: [question({ prompt: '  ' }), question(), question()] }),
      ]),
    ).toEqual(['El enunciado está vacío']);
  });

  it('rechaza campos desconocidos', () => {
    expect(
      validateContent([
        day('2030-03-11.json', { questions: [question(), question(), question()], extra: 1 }),
      ]).issues,
    ).toHaveLength(1);
  });

  it('no devuelve días si hay algún problema', () => {
    expect(validateContent([day('2030-03-11.json'), day('dia.json')]).days).toEqual([]);
  });
});

describe('dateFromFileName', () => {
  it('extrae la fecha de un nombre válido', () => {
    expect(dateFromFileName('2030-03-11.json')).toBe('2030-03-11');
  });

  it('devuelve null si no es una fecha', () => {
    expect(dateFromFileName('2030-13-01.json')).toBeNull();
    expect(dateFromFileName('notas.md')).toBeNull();
  });
});
