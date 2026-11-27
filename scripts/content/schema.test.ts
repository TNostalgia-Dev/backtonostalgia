import { describe, expect, it } from 'vitest';
import { dateFromFileName, MIN_ANSWERS, validateContent, type ContentFile } from './schema.ts';

/** Respuesta sin validar: el nivel puede ser cualquier texto. */
interface RawAnswer {
  label: string;
  tier: string;
}

/** Pregunta válida: 25 respuestas con una única Reliquia. */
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

  it('exige al menos 25 respuestas por pregunta', () => {
    const short = question();
    short.answers = short.answers.slice(1);
    expect(
      messages([day('2030-03-11.json', { questions: [short, question(), question()] })]),
    ).toEqual(['Cada pregunta necesita al menos 25 respuestas']);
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
        path: 'questions.0.answers.26.label',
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
    expect(result.issues.map((issue) => issue.path)).toEqual(['questions.0.answers.25.tier']);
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
