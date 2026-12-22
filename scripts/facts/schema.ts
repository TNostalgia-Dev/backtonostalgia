// Formato y validación de los hechos del año (spec year-facts; cambio
// hechos-historicos-con-foto, design.md, decisión 1). Un fichero por año en
// years/AAAA.json del repositorio privado del contenido:
//
// {
//   "year": 1934,
//   "facts": [{
//     "id": "1934-03",                 // estable: AAAA-NN
//     "text": "…",                     // 1-200 caracteres, en español
//     "category": "musica",            // ciencia|tecnologia|arte|musica|cine|deporte|vida
//     "scope": "espana",               // espana|latinoamerica|internacional
//     "more_info": "https://…",        // artículo concreto del tema
//     "wikidata": "Q…",                // opcional: tema principal (cascada de imágenes)
//     "related": ["Q…"],               // opcional: temas relacionados (cascada)
//     "image": null | {                // null: se muestra la ilustración de la categoría
//       "source": "wikidata", "page_url": "https://…", "download_url": "https://…",
//       "author": "…" | null, "license": "CC BY-SA 4.0", "license_url": "https://…" | null,
//       "alt": "…"
//     },
//     "rejected_images": ["https://…"], // opcional: candidatas rechazadas en la revisión
//     "reviewed": "…" | null           // huella de la revisión (reviewHash)
//   }]
// }
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { normalize } from '../../src/domain/normalize.ts';
import { MIN_YEAR } from '../../src/domain/yearTravel.ts';

/** Primer año con hechos: el año mínimo del viaje. */
export const FIRST_YEAR = MIN_YEAR;
/** Último año con hechos. */
export const LAST_YEAR = 2026;
/** Mínimo editorial de hechos por año: por debajo solo se avisa. */
export const MIN_FACTS = 10;
export const MAX_FACTS = 25;
export const MAX_TEXT_LENGTH = 200;
/** Años con al menos estos hechos reciben el aviso de prioridad hispana. */
export const HISPANIC_CHECK_FROM = 10;

export const CATEGORIES = [
  'ciencia',
  'tecnologia',
  'arte',
  'musica',
  'cine',
  'deporte',
  'vida',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SCOPES = ['espana', 'latinoamerica', 'internacional'] as const;

export const IMAGE_SOURCES = ['wikidata', 'commons', 'openverse', 'europeana', 'manual'] as const;

/**
 * Licencias admitidas, ya normalizadas (licenses.ts): dominio público, CC0 y
 * CC BY o CC BY-SA con su versión y, si la tiene, la jurisdicción ("CC BY-SA 3.0 ES") o
 * la variante para organizaciones intergubernamentales ("CC BY-SA 3.0 IGO").
 */
export const LICENSE_PATTERN =
  /^(Dominio público|CC0 1\.0|CC BY(-SA)? (1\.0|2\.0|2\.5|3\.0|4\.0)( [A-Z]{2}| IGO)?)$/;

/** Licencias que obligan a citar al autor. */
export function requiresAuthor(license: string): boolean {
  return license.startsWith('CC BY');
}

/**
 * Palabras de riesgo para el criterio positivo: el aviso no impide cargar, la
 * revisión decide. Se buscan al inicio de palabra en el texto normalizado.
 */
export const RISK_STEMS = [
  'guerra',
  'batalla',
  'muer',
  'fallec',
  'asesin',
  'atentad',
  'terremot',
  'epidemi',
  'pandemi',
  'bombarde',
  'incendi',
  'naufragi',
  'golpe de estado',
  'pronunciamient',
  'revoluci',
  'invasi',
  'masacr',
  'ejecuci',
  'catastrof',
  'inundaci',
  'huracan',
  'accidente',
  'crimen',
  'dictadur',
  'tropas',
  'huelga',
  'elecciones',
  'motin',
  'rebeli',
  'conquista',
] as const;

const RISK_PATTERN = new RegExp(`(^|[^a-zñ])(${RISK_STEMS.join('|')})`);

/** Palabra de riesgo que contiene el texto, o null. */
export function riskWord(text: string): string | null {
  const match = RISK_PATTERN.exec(normalize(text));
  return match?.[2] ?? null;
}

const HttpsUrl = z.url({ protocol: /^https$/, error: 'Debe ser una URL https://' });
const WikidataId = z.string().regex(/^Q[1-9][0-9]*$/, 'Debe ser un id de Wikidata (Q123)');

export const ImageSchema = z
  .strictObject({
    source: z.enum(IMAGE_SOURCES),
    page_url: HttpsUrl,
    download_url: HttpsUrl,
    author: z.string().trim().min(1).nullable(),
    license: z
      .string()
      .regex(LICENSE_PATTERN, 'Licencia no admitida (solo dominio público, CC0, CC BY y CC BY-SA)'),
    license_url: HttpsUrl.nullable(),
    alt: z.string().trim().min(1, 'La imagen necesita un texto alternativo').max(250),
  })
  .superRefine((image, ctx) => {
    if (requiresAuthor(image.license) && image.author === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['author'],
        message: `Una imagen ${image.license} necesita autor`,
      });
    }
  });

export type FactImage = z.infer<typeof ImageSchema>;

export const FactSchema = z.strictObject({
  id: z.string().regex(/^[0-9]{4}-[0-9]{2}$/, 'El id debe ser AAAA-NN'),
  text: z
    .string()
    .refine((text) => text === text.trim(), 'El texto tiene espacios al inicio o al final')
    .refine((text) => text.length >= 1 && text.length <= MAX_TEXT_LENGTH, {
      message: `El texto debe tener entre 1 y ${String(MAX_TEXT_LENGTH)} caracteres`,
    }),
  category: z.enum(CATEGORIES),
  scope: z.enum(SCOPES),
  more_info: HttpsUrl,
  wikidata: WikidataId.optional(),
  related: z.array(WikidataId).optional(),
  image: ImageSchema.nullable(),
  rejected_images: z.array(HttpsUrl).optional(),
  reviewed: z.string().nullable().optional(),
});

export type Fact = z.infer<typeof FactSchema>;

export const YearFileSchema = z
  .strictObject({
    year: z.number().int(),
    facts: z
      .array(FactSchema)
      .max(MAX_FACTS, `Un año no puede tener más de ${String(MAX_FACTS)} hechos`),
  })
  .superRefine((file, ctx) => {
    if (file.year < FIRST_YEAR || file.year > LAST_YEAR) {
      ctx.addIssue({
        code: 'custom',
        path: ['year'],
        message: `El año debe estar entre ${String(FIRST_YEAR)} y ${String(LAST_YEAR)}`,
      });
    }
    const ids = new Set<string>();
    const texts = new Map<string, string>();
    file.facts.forEach((fact, index) => {
      if (!fact.id.startsWith(`${String(file.year)}-`)) {
        ctx.addIssue({
          code: 'custom',
          path: ['facts', index, 'id'],
          message: `El id ${fact.id} debe empezar por ${String(file.year)}-`,
        });
      }
      if (ids.has(fact.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['facts', index, 'id'],
          message: `Id repetido: ${fact.id}`,
        });
      }
      ids.add(fact.id);
      const key = normalize(fact.text);
      const previous = texts.get(key);
      if (previous !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['facts', index, 'text'],
          message: `${fact.id} repite el texto de ${previous}`,
        });
      }
      texts.set(key, fact.id);
    });
  });

export type YearFile = z.infer<typeof YearFileSchema>;

/**
 * La imagen con sus campos en un orden fijo y sin espacios sobrantes, como la
 * deja ImageSchema. Así la huella es la misma tanto si se calcula sobre el
 * fichero tal cual (hoja de revisión) como sobre el hecho ya validado (carga).
 */
function canonicalImage(image: Fact['image']): unknown {
  if (image === null) return null;
  const trim = (value: string | null) => (typeof value === 'string' ? value.trim() : value);
  return {
    source: image.source,
    page_url: image.page_url,
    download_url: image.download_url,
    author: trim(image.author),
    license: image.license,
    license_url: image.license_url,
    alt: trim(image.alt),
  };
}

/** Huella de lo que se revisa: texto, enlace e imagen. Si cambia, el hecho vuelve a pendiente. */
export function reviewHash(fact: Pick<Fact, 'text' | 'more_info' | 'image'>): string {
  return createHash('sha256')
    .update(JSON.stringify([fact.text, fact.more_info, canonicalImage(fact.image)]))
    .digest('hex');
}

export function isReviewed(fact: Fact): boolean {
  return fact.reviewed != null && fact.reviewed === reviewHash(fact);
}

/** Hecho que se aprobó y después se ha cambiado: la carga lo retira hasta que se apruebe de nuevo. */
export function changedSinceReview(fact: Fact): boolean {
  return fact.reviewed != null && !isReviewed(fact);
}

export interface FactsFile {
  name: string;
  data: unknown;
}

export interface FactsIssue {
  file: string;
  path: string;
  message: string;
}

export interface ValidateFactsOptions {
  /** Exige al menos un hecho revisado en cada año de FIRST_YEAR a LAST_YEAR. */
  requireComplete?: boolean;
}

export interface FactsValidation {
  issues: FactsIssue[];
  warnings: FactsIssue[];
  years: YearFile[];
}

/** Año del nombre del fichero (AAAA.json), o null. */
export function yearFromFileName(name: string): number | null {
  const match = /^([0-9]{4})\.json$/.exec(name);
  return match?.[1] === undefined ? null : Number(match[1]);
}

function yearWarnings(file: string, year: YearFile): FactsIssue[] {
  const warnings: FactsIssue[] = [];
  year.facts.forEach((fact, index) => {
    const word = riskWord(fact.text);
    if (word !== null) {
      warnings.push({
        file,
        path: `facts.${String(index)}.text`,
        message: `${fact.id} contiene "${word}": comprueba que es un hecho positivo`,
      });
    }
  });
  if (year.facts.length >= HISPANIC_CHECK_FROM) {
    const hispanic = year.facts.filter((fact) => fact.scope !== 'internacional').length;
    if (hispanic * 3 < year.facts.length) {
      warnings.push({
        file,
        path: '',
        message: `Solo ${String(hispanic)} de ${String(year.facts.length)} hechos son de España o Latinoamérica (menos de un tercio)`,
      });
    }
  }
  return warnings;
}

/** Valida los ficheros de los años. Los avisos no impiden cargar. */
export function validateFacts(
  files: readonly FactsFile[],
  { requireComplete = false }: ValidateFactsOptions = {},
): FactsValidation {
  const issues: FactsIssue[] = [];
  const warnings: FactsIssue[] = [];
  const years: YearFile[] = [];

  for (const file of [...files].sort((a, b) => a.name.localeCompare(b.name))) {
    const fileYear = yearFromFileName(file.name);
    if (fileYear === null) {
      issues.push({ file: file.name, path: '', message: 'El nombre debe ser AAAA.json' });
      continue;
    }
    const result = YearFileSchema.safeParse(file.data);
    if (!result.success) {
      for (const issue of result.error.issues) {
        issues.push({ file: file.name, path: issue.path.join('.'), message: issue.message });
      }
      continue;
    }
    if (result.data.year !== fileYear) {
      issues.push({
        file: file.name,
        path: 'year',
        message: `El fichero ${file.name} tiene el año ${String(result.data.year)}`,
      });
      continue;
    }
    warnings.push(...yearWarnings(file.name, result.data));
    years.push(result.data);
  }

  const below = years.filter((year) => year.facts.length < MIN_FACTS).map((year) => year.year);
  if (below.length > 0) {
    warnings.push({
      file: 'years/',
      path: '',
      message: `${String(below.length)} años tienen menos de ${String(MIN_FACTS)} hechos (${compactYears(below)})`,
    });
  }

  if (requireComplete) {
    const published = new Set(
      years.filter((year) => year.facts.some(isReviewed)).map((year) => year.year),
    );
    const missing: number[] = [];
    for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
      if (!published.has(year)) {
        missing.push(year);
      }
    }
    if (missing.length > 0) {
      issues.push({
        file: 'years/',
        path: '',
        message: `Años sin ningún hecho revisado: ${compactYears(missing)}`,
      });
    }
  }

  return { issues, warnings, years: issues.length === 0 ? years : [] };
}

/** "1800-1803, 1810" a partir de una lista ordenada de años. */
export function compactYears(years: readonly number[]): string {
  const ranges: string[] = [];
  let start: number | undefined;
  let previous: number | undefined;
  for (const year of [...years, Number.NaN]) {
    if (start !== undefined && previous !== undefined && year !== previous + 1) {
      ranges.push(start === previous ? String(start) : `${String(start)}-${String(previous)}`);
      start = undefined;
    }
    start ??= year;
    previous = year;
  }
  return ranges.join(', ');
}
