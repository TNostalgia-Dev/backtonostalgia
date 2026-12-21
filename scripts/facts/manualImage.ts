// Elección de imágenes a mano (cambio ampliar-hechos-por-ano, design.md,
// decisión 5): buscar candidatas en Commons y poner la elegida en un hecho con
// su licencia, autor y URLs leídos de Commons, como en la cascada.
import type { Fetcher } from './http.ts';
import type { FactImage, YearFile } from './schema.ts';
import { apiUrl, commonsFile } from './sources/commons.ts';

export class ManualImageFailure extends Error {
  override name = 'ManualImageFailure';
}

interface SearchResponse {
  error?: { code?: string; info?: string };
  query?: { search?: { title: string }[] };
}

/** Commons está saturado: vale la pena reintentar al cabo de un rato. */
export class SearchBusy extends ManualImageFailure {
  override name = 'SearchBusy';
}

/** Ficheros de Commons (bitmap) que encajan con la búsqueda, en el orden de Commons. */
export async function searchCommons(
  fetcher: Fetcher,
  query: string,
  limit: number,
): Promise<string[]> {
  const data = (await fetcher.getJson(
    apiUrl({
      action: 'query',
      list: 'search',
      srnamespace: '6',
      srlimit: String(limit),
      srsearch: `${query} filetype:bitmap`,
    }),
  )) as SearchResponse;
  if (data.error !== undefined) {
    const message = `Commons no ha podido buscar: ${data.error.info ?? data.error.code ?? 'error'}`;
    throw data.error.code === 'cirrussearch-too-busy-error'
      ? new SearchBusy(message)
      : new ManualImageFailure(message);
  }
  return (data.query?.search ?? []).map((result) => result.title);
}

interface ArticleImagesResponse {
  error?: { code?: string; info?: string };
  query?: { pages?: { missing?: boolean; images?: { title: string }[] }[] };
}

/**
 * Ficheros que usa un artículo de Wikipedia (sin los SVG, que casi siempre son
 * banderas, iconos o logotipos). No depende de la búsqueda de Commons.
 */
export async function articleImages(
  fetcher: Fetcher,
  lang: string,
  title: string,
  limit: number,
): Promise<string[]> {
  const query = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    redirects: '1',
    prop: 'images',
    imlimit: '100',
    titles: title.replaceAll('_', ' '),
  });
  const data = (await fetcher.getJson(
    `https://${lang}.wikipedia.org/w/api.php?${query.toString()}`,
  )) as ArticleImagesResponse;
  if (data.error !== undefined) {
    throw new ManualImageFailure(`Wikipedia no ha respondido: ${data.error.info ?? 'error'}`);
  }
  const page = data.query?.pages?.[0];
  if (page === undefined || page.missing === true) {
    throw new ManualImageFailure(`No existe el artículo «${title}» en ${lang}.wikipedia`);
  }
  return (page.images ?? [])
    .map((image) => image.title.replace(/^[^:]+:/, 'File:'))
    .filter((file) => !/\.svg$/i.test(file))
    .slice(0, limit);
}

export interface Candidate {
  file: string;
  image: FactImage;
}

/** Candidatas con licencia válida entre los ficheros dados (las demás se descartan). */
export async function candidates(fetcher: Fetcher, files: readonly string[]): Promise<Candidate[]> {
  const out: Candidate[] = [];
  for (const file of files) {
    const image = await commonsFile(fetcher, file, 'manual');
    if (image !== null) out.push({ file, image });
  }
  return out;
}

/**
 * Cambia la imagen de un hecho (null: ilustración). La anterior pasa a
 * rejected_images. La huella de revisión se conserva: al no coincidir, el
 * hecho queda pendiente hasta que se apruebe de nuevo.
 */
export function setFactImage(file: YearFile, id: string, image: FactImage | null): YearFile {
  const index = file.facts.findIndex((fact) => fact.id === id);
  const fact = file.facts[index];
  if (fact === undefined) {
    throw new ManualImageFailure(`No existe el hecho ${id} en ${String(file.year)}`);
  }
  const rejected = new Set(fact.rejected_images ?? []);
  if (fact.image !== null && fact.image.page_url !== image?.page_url) {
    rejected.add(fact.image.page_url);
  }
  if (image !== null) rejected.delete(image.page_url);
  const facts = [...file.facts];
  facts[index] = {
    ...fact,
    image,
    ...(rejected.size > 0 ? { rejected_images: [...rejected] } : { rejected_images: undefined }),
  };
  return { ...file, facts };
}
