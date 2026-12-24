import { describe, expect, it } from 'vitest';
import {
  compactYears,
  FIRST_YEAR,
  changedSinceReview,
  isReviewed,
  LAST_YEAR,
  reviewHash,
  riskWord,
  validateFacts,
  type Fact,
  type FactsFile,
} from './schema.ts';

function fact(overrides: Partial<Fact> & { id: string }): Fact {
  return {
    text: `Hecho ${overrides.id}`,
    category: 'musica',
    scope: 'espana',
    more_info: `https://es.wikipedia.org/wiki/${overrides.id}`,
    image: {
      source: 'wikidata',
      page_url: 'https://commons.wikimedia.org/wiki/File:Foto.jpg',
      download_url: 'https://upload.wikimedia.org/foto.jpg',
      author: 'Autora',
      license: 'CC BY-SA 4.0',
      license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
      alt: 'Foto de ejemplo',
    },
    ...overrides,
  };
}

function reviewed(f: Fact): Fact {
  return { ...f, reviewed: reviewHash(f) };
}

function file(year: number, facts: unknown[], name = `${String(year)}.json`): FactsFile {
  return { name, data: { year, facts } };
}

function messages(files: FactsFile[], requireComplete = false): string[] {
  return validateFacts(files, { requireComplete }).issues.map(
    (i) => `${i.file} ${i.path}: ${i.message}`,
  );
}

describe('validateFacts', () => {
  it('acepta un año válido', () => {
    const result = validateFacts([file(1934, [fact({ id: '1934-01' })])]);
    expect(result.issues).toEqual([]);
    expect(result.years).toHaveLength(1);
  });

  describe('rango de años', () => {
    it('rechaza un hecho de 1799', () => {
      expect(messages([file(1799, [fact({ id: '1799-01' })])]).join()).toContain(
        'El año debe estar entre 1800 y 2026',
      );
    });

    it('el rango es de 1800 a 2026', () => {
      expect([FIRST_YEAR, LAST_YEAR]).toEqual([1800, 2026]);
    });

    it('con el contenido completo, falla si un año no tiene ningún hecho revisado', () => {
      const files = [];
      for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
        if (year !== 1823) {
          files.push(file(year, [reviewed(fact({ id: `${String(year)}-01` }))]));
        }
      }
      expect(messages(files, true)).toEqual(['years/ : Años sin ningún hecho revisado: 1823']);
      files.push(file(1823, [fact({ id: '1823-01' })]));
      expect(messages(files, true)).toEqual(['years/ : Años sin ningún hecho revisado: 1823']);
      files[files.length - 1] = file(1823, [reviewed(fact({ id: '1823-01' }))]);
      expect(messages(files, true)).toEqual([]);
    });

    it('sin exigir el contenido completo, no comprueba los años que faltan', () => {
      expect(messages([file(1950, [fact({ id: '1950-01' })])])).toEqual([]);
    });

    it('rechaza más de 25 hechos en un año', () => {
      const facts = Array.from({ length: 26 }, (_, i) =>
        fact({ id: `1987-${String(i + 1).padStart(2, '0')}` }),
      );
      expect(messages([file(1987, facts)]).join()).toContain('no puede tener más de 25 hechos');
    });

    it('el nombre del fichero tiene que coincidir con el año', () => {
      expect(messages([file(1934, [fact({ id: '1934-01' })], '1935.json')]).join()).toContain(
        'tiene el año 1934',
      );
      expect(messages([file(1934, [], 'mil.json')]).join()).toContain('AAAA.json');
    });
  });

  describe('datos de cada hecho', () => {
    it('exige el enlace "Más información" https', () => {
      const sinEnlace: Record<string, unknown> = { ...fact({ id: '1934-01' }) };
      delete sinEnlace.more_info;
      expect(messages([file(1934, [sinEnlace])]).join()).toContain('facts.0.more_info');
      expect(
        messages([
          file(1934, [fact({ id: '1934-01', more_info: 'http://es.wikipedia.org/' })]),
        ]).join(),
      ).toContain('https://');
    });

    it('rechaza textos repetidos en el mismo año tras normalizar', () => {
      const result = messages([
        file(1992, [
          fact({ id: '1992-01', text: 'Barcelona acoge los Juegos Olímpicos' }),
          fact({ id: '1992-02', text: 'BARCELONA acoge los juegos olímpicos' }),
        ]),
      ]);
      expect(result.join()).toContain('1992-02 repite el texto de 1992-01');
    });

    it('rechaza textos de más de 200 caracteres, vacíos o con espacios sobrantes', () => {
      expect(
        messages([file(1934, [fact({ id: '1934-01', text: 'a'.repeat(201) })])]).join(),
      ).toContain('entre 1 y 200');
      expect(messages([file(1934, [fact({ id: '1934-01', text: '' })])]).join()).toContain(
        'entre 1 y 200',
      );
      expect(messages([file(1934, [fact({ id: '1934-01', text: ' Hecho' })])]).join()).toContain(
        'espacios',
      );
    });

    it('rechaza categorías y ámbitos desconocidos', () => {
      expect(
        messages([file(1934, [{ ...fact({ id: '1934-01' }), category: 'sucesos' }])]).join(),
      ).toContain('facts.0.category');
      expect(
        messages([file(1934, [{ ...fact({ id: '1934-01' }), scope: 'europa' }])]).join(),
      ).toContain('facts.0.scope');
    });

    it('el id empieza por el año y no se repite', () => {
      expect(messages([file(1934, [fact({ id: '1935-01' })])]).join()).toContain(
        'debe empezar por 1934-',
      );
      expect(
        messages([
          file(1934, [fact({ id: '1934-01' }), fact({ id: '1934-01', text: 'Otro' })]),
        ]).join(),
      ).toContain('Id repetido');
    });
  });

  describe('licencias de las imágenes', () => {
    function withLicense(license: string, author: string | null = 'Autora') {
      const f = fact({ id: '1934-01' });
      return file(1934, [{ ...f, image: { ...f.image, license, author } }]);
    }

    it.each([
      'Dominio público',
      'CC0 1.0',
      'CC BY 2.0',
      'CC BY-SA 3.0',
      'CC BY-SA 3.0 ES',
      'CC BY-SA 4.0',
    ])('acepta %s', (license) => {
      expect(messages([withLicense(license)])).toEqual([]);
    });

    it.each([
      'CC BY-NC 2.0',
      'CC BY-ND 4.0',
      'CC BY-NC-SA 3.0',
      'Todos los derechos reservados',
      '',
    ])('rechaza %s', (license) => {
      expect(messages([withLicense(license)]).join()).toContain('Licencia no admitida');
    });

    it('una imagen CC BY-SA necesita autor', () => {
      expect(messages([withLicense('CC BY-SA 4.0', null)]).join()).toContain('necesita autor');
    });

    it('una imagen en dominio público puede no tener autor', () => {
      expect(messages([withLicense('Dominio público', null)])).toEqual([]);
    });

    it('toda imagen necesita texto alternativo', () => {
      const f = fact({ id: '1934-01' });
      expect(messages([file(1934, [{ ...f, image: { ...f.image, alt: ' ' } }])]).join()).toContain(
        'texto alternativo',
      );
    });

    it('un hecho sin imagen es válido (se mostrará la ilustración)', () => {
      expect(messages([file(1934, [fact({ id: '1934-01', image: null })])])).toEqual([]);
    });
  });

  describe('avisos', () => {
    function warnings(files: FactsFile[]): string[] {
      return validateFacts(files).warnings.map((w) => w.message);
    }

    it('avisa de las palabras de riesgo sin fallar', () => {
      const files = [
        file(1854, [fact({ id: '1854-01', text: 'Termina la batalla de Vicálvaro' })]),
      ];
      expect(validateFacts(files).issues).toEqual([]);
      expect(warnings(files).join()).toContain('1854-01 contiene "batalla"');
    });

    it('avisa si menos de un tercio de los hechos son hispanos en un año con 10 o más', () => {
      const facts = Array.from({ length: 20 }, (_, i) =>
        fact({
          id: `1965-${String(i + 1).padStart(2, '0')}`,
          scope: i < 4 ? 'espana' : 'internacional',
        }),
      );
      expect(warnings([file(1965, facts)]).join()).toContain(
        'Solo 4 de 20 hechos son de España o Latinoamérica',
      );
      expect(validateFacts([file(1965, facts)]).issues).toEqual([]);
    });

    it('no avisa de la prioridad hispana con menos de 10 hechos', () => {
      const facts = [fact({ id: '1965-01', scope: 'internacional' })];
      expect(warnings([file(1965, facts)]).join()).not.toContain('España');
    });

    function facts(year: number, count: number): Fact[] {
      return Array.from({ length: count }, (_, i) =>
        fact({ id: `${String(year)}-${String(i + 1).padStart(2, '0')}` }),
      );
    }

    it('resume los años por debajo del mínimo editorial de 10 hechos', () => {
      expect(warnings([file(1841, facts(1841, 7)), file(1842, facts(1842, 9))])).toContain(
        '2 años tienen menos de 10 hechos (1841-1842)',
      );
      expect(validateFacts([file(1841, facts(1841, 7))]).issues).toEqual([]);
    });

    it('no avisa de pocos hechos si todos los años tienen 10 o más', () => {
      expect(
        warnings([file(1950, facts(1950, 10)), file(1951, facts(1951, 12))]).join(),
      ).not.toContain('menos de');
    });
  });
});

describe('riskWord', () => {
  it.each([
    ['Muere el pintor', 'muer'],
    ['Estalla la guerra', 'guerra'],
    ['Un TERREMOTO sacude la ciudad', 'terremot'],
    ['Golpe de Estado en el país', 'golpe de estado'],
  ])('%s → %s', (text, word) => {
    expect(riskWord(text)).toBe(word);
  });

  it.each([
    'Nace el pintor Vincent van Gogh',
    'Se inaugura el Teatro Real',
    'Primer partido de fútbol',
  ])('%s no tiene palabras de riesgo', (text) => {
    expect(riskWord(text)).toBeNull();
  });
});

describe('revisión', () => {
  it('un hecho con la huella de su contenido está revisado', () => {
    expect(isReviewed(reviewed(fact({ id: '1955-01' })))).toBe(true);
  });

  it('un hecho sin huella está pendiente', () => {
    expect(isReviewed(fact({ id: '1955-01' }))).toBe(false);
  });

  it('cambiar la imagen, el texto o el enlace de un hecho revisado lo devuelve a pendiente', () => {
    const f = reviewed(fact({ id: '1955-01' }));
    expect(isReviewed({ ...f, text: 'Otro texto' })).toBe(false);
    expect(isReviewed({ ...f, more_info: 'https://es.wikipedia.org/wiki/Otro' })).toBe(false);
    expect(isReviewed({ ...f, image: null })).toBe(false);
  });

  it('cambiar la categoría no afecta a la revisión', () => {
    const f = reviewed(fact({ id: '1955-01' }));
    expect(isReviewed({ ...f, category: 'cine' })).toBe(true);
  });

  it('la huella no depende del orden de los campos de la imagen ni de los espacios que quita la validación', () => {
    const f = reviewed(fact({ id: '1955-01' }));
    const image = f.image!;
    const reordered = {
      alt: ` ${image.alt} `,
      author: image.author === null ? null : `${image.author} `,
      license_url: image.license_url,
      license: image.license,
      download_url: image.download_url,
      page_url: image.page_url,
      source: image.source,
    };
    expect(isReviewed({ ...f, image: reordered })).toBe(true);
    expect(isReviewed({ ...f, image: { ...image, alt: 'Otra descripción' } })).toBe(false);
  });

  it('un hecho aprobado y cambiado después se distingue de uno nunca revisado', () => {
    const f = reviewed(fact({ id: '1955-01' }));
    expect(changedSinceReview({ ...f, text: 'Otro texto' })).toBe(true);
    expect(changedSinceReview(f)).toBe(false);
    expect(changedSinceReview(fact({ id: '1955-01' }))).toBe(false);
  });
});

describe('compactYears', () => {
  it('agrupa los años consecutivos', () => {
    expect(compactYears([1800, 1801, 1802, 1810, 1820, 1821])).toBe('1800-1802, 1810, 1820-1821');
  });
});
