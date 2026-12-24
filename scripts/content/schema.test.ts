import { describe, expect, it } from 'vitest';
import {
  dateFromFileName,
  MAX_LABEL_LENGTH,
  MIN_ANSWERS,
  MIN_ANSWERS_LEGACY,
  MIN_ANSWERS_PROPIEDAD,
  validateContent,
  type ContentFile,
  type ValidateOptions,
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

/** Los casos de antes de los tipos y los alias: sin día de corte a la vista. */
const BEFORE_REWORK = { reworkedFrom: '9999-12-31' };

function validate(files: ContentFile[], options: ValidateOptions = {}) {
  return validateContent(files, { ...BEFORE_REWORK, ...options });
}

function messages(files: ContentFile[]): string[] {
  return validate(files).issues.map((issue) => issue.message);
}

describe('validateContent', () => {
  it('acepta días válidos y los numera desde el primero', () => {
    const result = validate([day('2030-03-12.json'), day('2030-03-11.json')]);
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
      validate(
        [day('2030-03-11.json', { questions: [legacy, legacy, legacy] }), day('2030-03-12.json')],
        options,
      ).issues,
    ).toEqual([]);
    expect(
      validate(
        [day('2030-03-11.json', { questions: [short, legacy, legacy] })],
        options,
      ).issues.map((issue) => issue.message),
    ).toEqual(['Cada pregunta necesita al menos 25 respuestas']);
    expect(
      validate([day('2030-03-12.json', { questions: [legacy, legacy, legacy] })], options).issues,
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
    const result = validate([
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
      { label: 'Pato', tier: 'siempre' },
      { label: 'Plato', tier: 'retro' },
    ];
    const result = validate([
      day('2030-03-11.json', { questions: [similar, question(), question()] }),
    ]);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toContainEqual({
      file: '2030-03-11.json',
      path: 'questions.0.answers.51.label',
      message: '"Plato" se parece mucho a "Pato": comprueba que son respuestas distintas',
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
      { label: 'Gato', tier: 'siempre' },
      { label: 'Rato', tier: 'retro' },
      { label: 'Lavadora', tier: 'siempre' },
      { label: 'Lavadero', tier: 'retro' },
    ];
    const result = validate([
      day('2030-03-11.json', { questions: [pairs, question(), question()] }),
    ]);
    const messages = result.warnings.map((warning) => warning.message);
    expect(result.issues).toEqual([]);
    expect(messages).not.toContain(
      '"Oca" se parece mucho a "Vaca": comprueba que son respuestas distintas',
    );
    expect(messages).not.toContain(
      '"Cordero" se parece mucho a "Carnero": comprueba que son respuestas distintas',
    );
    expect(messages).not.toContain(
      '"Rato" se parece mucho a "Gato": comprueba que son respuestas distintas',
    );
    expect(messages).toContain(
      '"Lavadero" se parece mucho a "Lavadora": comprueba que son respuestas distintas',
    );
  });

  it('avisa de los plurales en -ces', () => {
    const ces = question();
    ces.answers = [...ces.answers, { label: 'Peces', tier: 'ayer' }];
    const result = validate([day('2030-03-11.json', { questions: [ces, question(), question()] })]);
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
    const result = validate([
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
    const result = validate([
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
    const result = validate([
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
    const { issues } = validate([withLabel('a'.repeat(101))]);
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
      validate([
        day('2030-03-11.json', { questions: [question(), question(), question()], extra: 1 }),
      ]).issues,
    ).toHaveLength(1);
  });

  it('no devuelve días si hay algún problema', () => {
    expect(validate([day('2030-03-11.json'), day('dia.json')]).days).toEqual([]);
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

describe('validateContent desde REWORKED_FROM (tipos y alias)', () => {
  interface ReworkedAnswer {
    label: string;
    tier: string;
    aliases?: string[];
  }

  /** Respuestas de relleno sin pares casi iguales: "Cosa aaa", "Cosa aab"... */
  function filler(count: number): ReworkedAnswer[] {
    return Array.from({ length: count }, (_, i) => ({
      label: `Cosa ${String.fromCodePoint(97 + (i % 26)).repeat(3)} ${String.fromCodePoint(97 + Math.floor(i / 26)).repeat(3)}`,
      tier: 'vintage',
    }));
  }

  function reworked(kind: string, answers: ReworkedAnswer[], extra: ReworkedAnswer[] = []) {
    return {
      kind,
      prompt: `Pregunta ${kind}`,
      answers: [...answers, ...extra, { label: 'Dedal', tier: 'reliquia' }],
    };
  }

  function reworkedDay(
    overrides: { categoria?: unknown; cerrada?: unknown; propiedad?: unknown } = {},
  ): unknown {
    return {
      questions: [
        overrides.categoria ?? reworked('categoria', filler(10)),
        overrides.cerrada ?? reworked('cerrada', filler(18)),
        overrides.propiedad ?? reworked('propiedad', filler(299)),
      ],
    };
  }

  function check(data: unknown) {
    return validateContent([{ name: '2026-12-05.json', data }]);
  }

  it('acepta un día con los tres tipos en orden, cerradas pequeñas y 300 en la propiedad', () => {
    const result = check(reworkedDay());
    expect(result.issues).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('exige 300 respuestas en una pregunta de propiedad', () => {
    const short = reworked('propiedad', filler(298));
    expect(short.answers).toHaveLength(MIN_ANSWERS_PROPIEDAD - 1);
    expect(check(reworkedDay({ propiedad: short })).issues.map((i) => i.message)).toEqual([
      'Cada pregunta de propiedad necesita al menos 300 respuestas',
    ]);
  });

  it('exige el tipo en cada pregunta', () => {
    const withoutKind: Partial<ReturnType<typeof reworked>> = reworked('categoria', filler(10));
    delete withoutKind.kind;
    expect(check(reworkedDay({ categoria: withoutKind })).issues).toContainEqual({
      file: '2026-12-05.json',
      path: 'questions.0.kind',
      message: 'Falta el tipo de la pregunta: categoria, cerrada o propiedad',
    });
  });

  it('exige el orden categoria, cerrada, propiedad', () => {
    const result = check({
      questions: [
        reworked('cerrada', filler(18)),
        reworked('categoria', filler(10)),
        reworked('propiedad', filler(299)),
      ],
    });
    expect(result.issues.map((i) => i.message)).toEqual([
      'Las preguntas del día deben ir en este orden de tipos: categoria, cerrada, propiedad',
    ]);
  });

  it('mantiene las reglas de antes el día anterior al corte', () => {
    expect(
      validateContent([
        { name: '2026-12-04.json', data: { questions: [question(), question(), question()] } },
      ]).issues,
    ).toEqual([]);
  });

  it('acepta alias y avisa solo entre formas de respuestas distintas', () => {
    const result = check(
      reworkedDay({
        categoria: reworked('categoria', filler(10), [
          { label: 'Nevera', tier: 'siempre', aliases: ['Frigorífico', 'Frigo'] },
          { label: 'Whisky', tier: 'retro', aliases: ['Wiski'] },
          { label: 'Trigo', tier: 'retro' },
          { label: 'Motocicleta', tier: 'ayer', aliases: ['Moto'] },
          { label: 'Mono', tier: 'retro' },
        ]),
      }),
    );
    expect(result.issues).toEqual([]);
    expect(result.warnings.map((w) => w.message)).toEqual([
      '"Mono" se parece mucho a "Moto" (alias de "Motocicleta"): comprueba que son respuestas distintas',
    ]);
  });

  describe('un aviso por pareja de respuestas', () => {
    const messages = (extra: ReworkedAnswer[]) => {
      const result = check(reworkedDay({ categoria: reworked('categoria', filler(10), extra) }));
      expect(result.issues).toEqual([]);
      return result.warnings.map((w) => w.message);
    };

    it('agrupa las parejas de formas de dos respuestas y dice cuántas más hay', () => {
      expect(
        messages([
          { label: 'Pato', tier: 'siempre', aliases: ['Patos'] },
          { label: 'Plato', tier: 'retro', aliases: ['Platos'] },
        ]),
      ).toEqual([
        '"Plato" se parece mucho a "Pato", y 1 pareja de formas más: comprueba que son respuestas distintas',
      ]);
    });

    it('con una sola pareja de formas no menciona otras', () => {
      expect(
        messages([
          { label: 'Pato', tier: 'siempre' },
          { label: 'Plato', tier: 'retro' },
        ]),
      ).toEqual(['"Plato" se parece mucho a "Pato": comprueba que son respuestas distintas']);
    });

    it('con tres respuestas parecidas avisa de cada pareja casi igual una vez', () => {
      expect(
        messages([
          { label: 'Pato', tier: 'siempre' },
          { label: 'Plato', tier: 'retro' },
          { label: 'Palto', tier: 'vintage' },
        ]),
      ).toEqual([
        '"Plato" se parece mucho a "Pato": comprueba que son respuestas distintas',
        '"Palto" se parece mucho a "Pato": comprueba que son respuestas distintas',
      ]);
    });

    it('cita la pareja de formas más parecida', () => {
      expect(
        messages([
          { label: 'Lavadora', tier: 'siempre', aliases: ['Lavadoras'] },
          { label: 'Lavadero', tier: 'retro', aliases: ['Lavadoral'] },
        ]),
      ).toEqual([
        '"Lavadoral" (alias de "Lavadero") se parece mucho a "Lavadora", y 2 parejas de formas más: comprueba que son respuestas distintas',
      ]);
    });
  });

  it.each([
    [
      'un alias igual a otra respuesta',
      [
        { label: 'Nevera', tier: 'siempre', aliases: ['Frigorífico'] },
        { label: 'Frigorifico', tier: 'ayer' },
      ],
      '"Frigorifico" repite "Frigorífico" (alias de "Nevera") tras normalizar: son dos respuestas con la misma forma',
    ],
    [
      'un alias repetido en dos respuestas',
      [
        { label: 'Bicicleta', tier: 'siempre', aliases: ['Bici'] },
        { label: 'Bicicleta eléctrica', tier: 'ayer', aliases: ['Bici'] },
      ],
      '"Bici" (alias de "Bicicleta eléctrica") repite "Bici" (alias de "Bicicleta") tras normalizar: son dos respuestas con la misma forma',
    ],
    [
      'un alias igual a su forma principal',
      [{ label: 'Móvil', tier: 'siempre', aliases: ['movil'] }],
      '"movil" (alias de "Móvil") repite "Móvil" tras normalizar',
    ],
  ])('rechaza %s', (_name, extra, message) => {
    const result = check(reworkedDay({ categoria: reworked('categoria', filler(10), extra) }));
    expect(result.issues.map((i) => i.message)).toEqual([message]);
  });

  it('rechaza el singular y el plural como respuestas distintas, también a través de un alias', () => {
    const result = check(
      reworkedDay({
        categoria: reworked('categoria', filler(10), [
          { label: 'Moneda', tier: 'siempre' },
          { label: 'Monedas', tier: 'ayer' },
          { label: 'Nevera', tier: 'siempre', aliases: ['Frigorífico'] },
          { label: 'Frigoríficos', tier: 'retro' },
        ]),
      }),
    );
    expect(result.issues.map((i) => i.message)).toEqual([
      '"Monedas" y "Moneda" son la misma respuesta en singular y en plural: declara una como alias de la otra',
      '"Frigoríficos" y "Frigorífico" (alias de "Nevera") son la misma respuesta en singular y en plural: declara una como alias de la otra',
    ]);
  });

  it('acepta el plural como alias', () => {
    const result = check(
      reworkedDay({
        categoria: reworked('categoria', filler(10), [
          { label: 'Gafas de sol', tier: 'siempre', aliases: ['Gafa de sol'] },
        ]),
      }),
    );
    expect(result.issues).toEqual([]);
  });

  it('no avisa del plural en -ces si su singular es alias', () => {
    const result = check(
      reworkedDay({
        categoria: reworked('categoria', filler(10), [
          { label: 'Peces', tier: 'ayer', aliases: ['Pez'] },
          { label: 'Luces', tier: 'ayer' },
        ]),
      }),
    );
    expect(result.warnings.map((w) => w.message)).toEqual([
      '"Luces" es un plural en -ces: la sugerencia no ayuda a quien escriba el singular',
    ]);
  });

  it('rechaza un alias de más de 100 caracteres', () => {
    const result = check(
      reworkedDay({
        categoria: reworked('categoria', filler(10), [
          { label: 'Nevera', tier: 'siempre', aliases: ['a'.repeat(MAX_LABEL_LENGTH + 1)] },
        ]),
      }),
    );
    expect(result.issues).toEqual([
      {
        file: '2026-12-05.json',
        path: 'questions.0.answers.10.aliases.0',
        message: 'El alias tiene más de 100 caracteres',
      },
    ]);
  });
  describe('aviso de palabras generales (desde OBVIOUS_FROM)', () => {
    const ALL_GENERAL: ReworkedAnswer[] = [
      { label: 'Personas', tier: 'siempre' },
      { label: 'Trabajadores', tier: 'siempre' },
      { label: 'Tiendas', tier: 'siempre' },
      { label: 'Comida', tier: 'siempre' },
      { label: 'Bebidas', tier: 'siempre' },
      { label: 'Seguridad', tier: 'siempre' },
      { label: 'Baños', tier: 'siempre' },
      { label: 'Luces', tier: 'siempre', aliases: ['Luz'] },
    ];

    function place(prompt: string, extra: ReworkedAnswer[]) {
      return { ...reworked('propiedad', filler(299 - extra.length), extra), prompt };
    }

    function checkOn(date: string, propiedad: unknown) {
      return validateContent([{ name: `${date}.json`, data: reworkedDay({ propiedad }) }]);
    }

    const generalMessages = (result: ReturnType<typeof checkOn>) =>
      result.warnings.map((w) => w.message).filter((m) => m.includes('palabra general'));

    it('avisa de cada palabra general que falta en una pregunta de lugar, sin impedir la carga', () => {
      const withoutPeople = ALL_GENERAL.filter(
        (a) => a.label !== 'Personas' && a.label !== 'Trabajadores',
      );
      const result = checkOn(
        '2026-12-08',
        place('Cosas que hay en un observatorio', withoutPeople),
      );
      expect(result.issues).toEqual([]);
      expect(result.days).toHaveLength(1);
      expect(result.warnings).toContainEqual({
        file: '2026-12-08.json',
        path: 'questions.2',
        message:
          '"Cosas que hay en un observatorio" no acepta ninguna forma de la palabra general "personas": añádela si encaja en el lugar',
      });
      expect(generalMessages(result)).toHaveLength(2);
      expect(generalMessages(result)[1]).toContain('"trabajadores"');
    });

    it('una palabra general como alias cuenta como presente', () => {
      const answers = ALL_GENERAL.map((a) =>
        a.label === 'Personas' ? { label: 'Huéspedes', tier: 'siempre', aliases: ['Gente'] } : a,
      );
      const result = checkOn('2026-12-08', place('Cosas que hay en un hotel', answers));
      expect(generalMessages(result)).toEqual([]);
    });

    it('no avisa en una pregunta que no es de lugar', () => {
      const result = checkOn('2026-12-08', place('Cosas que tienen enchufe', []));
      expect(generalMessages(result)).toEqual([]);
    });

    it('no avisa en los días anteriores a OBVIOUS_FROM', () => {
      const result = checkOn('2026-12-07', place('Cosas que hay en un observatorio', []));
      expect(generalMessages(result)).toEqual([]);
    });
  });
});
