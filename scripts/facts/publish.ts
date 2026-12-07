// Publica los hechos revisados de cada año (spec year-facts, "Carga de los
// hechos"; design.md, decisión 9): prepara y sube las imágenes que faltan,
// carga los hechos con content_upsert_year_facts y borra las imágenes del año
// que ya no usa ningún hecho. Los hechos sin revisar no se publican. Después
// publica los créditos de cada década tocada en credits/<década>.json, que la
// página /creditos lee sin sesión (design.md, decisión 6).
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prepareImage, type PreparedImage } from './image.ts';
import { isReviewed, type Fact, type YearFile } from './schema.ts';

/** Hecho tal como lo recibe content_upsert_year_facts. */
export interface PublishedFact {
  id: string;
  text: string;
  category: string;
  scope: string;
  more_info: string;
  image: {
    path: string;
    width: number;
    height: number;
    alt: string;
    author: string | null;
    license: string;
    license_url: string | null;
    page_url: string;
  } | null;
}

export interface FactsStore {
  /** Rutas de las imágenes del año en el bucket ("1987/1987-04-ab12cd34.webp"). */
  listImages(year: number): Promise<string[]>;
  uploadImage(path: string, data: Buffer): Promise<void>;
  removeImages(paths: string[]): Promise<void>;
  upsertYear(year: number, facts: PublishedFact[]): Promise<{ changed: number; deleted: number }>;
  /** Créditos de la década según la base de datos (content_image_credits). */
  imageCredits(decade: number): Promise<unknown[]>;
  /** Contenido actual de credits/<década>.json, o null si no existe. */
  readCredits(decade: number): Promise<string | null>;
  writeCredits(decade: number, json: string): Promise<void>;
}

/** Imagen preparada de un hecho (descarga + prepareImage), con o sin caché. */
export type Prepare = (
  fact: Fact & { image: NonNullable<Fact['image']> },
) => Promise<Omit<PreparedImage, 'data'> & { data: () => Promise<Buffer> }>;

export interface PublishSummary {
  years: number;
  published: number;
  pending: string[];
  uploaded: number;
  removed: number;
  changed: number;
  deleted: number;
  /** Ficheros de créditos por década que se han escrito. */
  credits: number;
}

export async function publishFacts(
  years: readonly YearFile[],
  store: FactsStore,
  prepare: Prepare,
  log: (line: string) => void = () => undefined,
): Promise<PublishSummary> {
  const summary: PublishSummary = {
    years: 0,
    published: 0,
    pending: [],
    uploaded: 0,
    removed: 0,
    changed: 0,
    deleted: 0,
    credits: 0,
  };
  for (const file of years) {
    const existing = new Set(await store.listImages(file.year));
    const used = new Set<string>();
    const published: PublishedFact[] = [];
    for (const fact of file.facts) {
      if (!isReviewed(fact)) {
        summary.pending.push(fact.id);
        continue;
      }
      let image: PublishedFact['image'] = null;
      if (fact.image !== null) {
        const prepared = await prepare({ ...fact, image: fact.image });
        if (!existing.has(prepared.path)) {
          await store.uploadImage(prepared.path, await prepared.data());
          existing.add(prepared.path);
          summary.uploaded++;
        }
        used.add(prepared.path);
        image = {
          path: prepared.path,
          width: prepared.width,
          height: prepared.height,
          alt: fact.image.alt,
          author: fact.image.author,
          license: fact.image.license,
          license_url: fact.image.license_url,
          page_url: fact.image.page_url,
        };
      }
      published.push({
        id: fact.id,
        text: fact.text,
        category: fact.category,
        scope: fact.scope,
        more_info: fact.more_info,
        image,
      });
    }
    const result = await store.upsertYear(file.year, published);
    const orphans = [...existing].filter((p) => !used.has(p));
    if (orphans.length > 0) {
      await store.removeImages(orphans);
    }
    summary.years++;
    summary.published += published.length;
    summary.changed += result.changed;
    summary.deleted += result.deleted;
    summary.removed += orphans.length;
    log(
      `  ${String(file.year)}: ${String(published.length)} publicados, ${String(result.changed)} cambiados, ` +
        `${String(result.deleted)} borrados, ${String(orphans.length)} imágenes huérfanas`,
    );
  }
  const decades = [...new Set(years.map((file) => Math.floor(file.year / 10) * 10))];
  for (const decade of decades) {
    const json = `${JSON.stringify(await store.imageCredits(decade))}
`;
    if ((await store.readCredits(decade)) !== json) {
      await store.writeCredits(decade, json);
      summary.credits++;
    }
  }
  return summary;
}

/**
 * Prepara las imágenes con caché en disco (.cache/images/ del repositorio del
 * contenido): una segunda carga no vuelve a descargar ni a convertir nada.
 */
export function cachedPrepare(
  cacheDir: string,
  download: (url: string) => Promise<Buffer>,
): Prepare {
  return async (fact) => {
    const key = createHash('sha256')
      .update(`${fact.id}\n${fact.image.download_url}`)
      .digest('hex')
      .slice(0, 32);
    const metaFile = path.join(cacheDir, `${key}.json`);
    const dataFile = path.join(cacheDir, `${key}.webp`);
    try {
      const meta = JSON.parse(await readFile(metaFile, 'utf8')) as Omit<PreparedImage, 'data'>;
      return { ...meta, data: () => readFile(dataFile) };
    } catch {
      const prepared = await prepareImage(await download(fact.image.download_url), fact.id);
      await mkdir(cacheDir, { recursive: true });
      await writeFile(dataFile, prepared.data);
      const meta = { path: prepared.path, width: prepared.width, height: prepared.height };
      await writeFile(metaFile, JSON.stringify(meta), 'utf8');
      return { ...meta, data: () => Promise.resolve(prepared.data) };
    }
  };
}
