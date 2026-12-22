// Publica los hechos revisados de cada año (spec year-facts, "Carga de los
// hechos"; design.md, decisión 9): prepara y sube las imágenes que faltan,
// carga los hechos con content_upsert_year_facts y borra las imágenes del año
// que ya no usa ningún hecho. Los hechos sin revisar no se publican. Después
// publica los créditos de cada década tocada en credits/<década>.json, que la
// página /creditos lee sin sesión (design.md, decisión 6). Si la carga falla a
// medias, antes de propagar el error actualiza los créditos de las décadas de
// los años que ya ha publicado.
import { createHash } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { MAX_SIZE, prepareImage, WEBP_QUALITY, type PreparedImage } from './image.ts';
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
  const decadeOf = (year: number) => Math.floor(year / 10) * 10;
  async function refreshCredits(decades: Iterable<number>) {
    for (const decade of decades) {
      const json = `${JSON.stringify(await store.imageCredits(decade))}
`;
      if ((await store.readCredits(decade)) !== json) {
        await store.writeCredits(decade, json);
        summary.credits++;
      }
    }
  }
  // Décadas con algún año ya cargado en la base de datos.
  const touched = new Set<number>();
  try {
    for (const file of years) {
      await publishYear(file);
      touched.add(decadeOf(file.year));
    }
  } catch (error) {
    await refreshCredits(touched);
    throw error;
  }
  await refreshCredits(new Set(years.map((file) => decadeOf(file.year))));
  return summary;

  async function publishYear(file: YearFile) {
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
    // El tamaño y la calidad entran en la clave: si cambian, se prepara de nuevo.
    const key = createHash('sha256')
      .update([fact.id, fact.image.download_url, String(MAX_SIZE), String(WEBP_QUALITY)].join('\n'))
      .digest('hex')
      .slice(0, 32);
    const metaFile = path.join(cacheDir, `${key}.json`);
    const dataFile = path.join(cacheDir, `${key}.webp`);
    try {
      const meta = JSON.parse(await readFile(metaFile, 'utf8')) as Omit<PreparedImage, 'data'>;
      // Si falta la imagen preparada, también se prepara de nuevo.
      await access(dataFile);
      return { ...meta, data: () => readFile(dataFile) };
    } catch {
      let prepared: PreparedImage;
      try {
        prepared = await prepareImage(await download(fact.image.download_url), fact.id);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`${fact.id}: ${reason} (${fact.image.download_url})`, { cause: error });
      }
      await mkdir(cacheDir, { recursive: true });
      await writeFile(dataFile, prepared.data);
      const meta = { path: prepared.path, width: prepared.width, height: prepared.height };
      await writeFile(metaFile, JSON.stringify(meta), 'utf8');
      return { ...meta, data: () => Promise.resolve(prepared.data) };
    }
  };
}
