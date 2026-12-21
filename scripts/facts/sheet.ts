// Hoja de miniaturas de un año (spec year-facts, "Comprobación de enlaces e
// imágenes"; cambio ampliar-hechos-por-ano, design.md, decisión 3): una
// cuadrícula con la miniatura de cada hecho, sin recortar, rotulada con su id
// y su texto, para mirar de una vez si cada imagen corresponde a su hecho.
import sharp, { type OverlayOptions } from 'sharp';
import type { Fact } from './schema.ts';

export const COLUMNS = 5;
export const THUMB_WIDTH = 320;
export const THUMB_HEIGHT = 240;
const LABEL_HEIGHT = 78;
const GAP = 12;
const CELL_WIDTH = THUMB_WIDTH;
const CELL_HEIGHT = THUMB_HEIGHT + LABEL_HEIGHT;
const CHARS_PER_LINE = 48;
const TEXT_LINES = 3;
const BACKGROUND = { r: 245, g: 242, b: 235, alpha: 1 };

/** URL de la miniatura: la de Commons si la imagen está allí y, si no, la de descarga. */
export function thumbnailUrl(image: NonNullable<Fact['image']>, width = THUMB_WIDTH): string {
  const name =
    /^https:\/\/commons\.wikimedia\.org\/wiki\/File:(.+)$/.exec(image.page_url)?.[1] ??
    /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?]+)/.exec(
      image.download_url,
    )?.[1];
  return name === undefined
    ? image.download_url
    : `https://commons.wikimedia.org/wiki/Special:FilePath/${name}?width=${String(width)}`;
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** Parte el texto en líneas de CHARS_PER_LINE como mucho; la última lleva "…" si no cabe. */
export function wrap(text: string, chars = CHARS_PER_LINE, lines = TEXT_LINES): string[] {
  const out: string[] = [];
  let current = '';
  for (const word of text.split(/\s+/)) {
    const next = current === '' ? word : `${current} ${word}`;
    if (next.length <= chars) {
      current = next;
      continue;
    }
    if (current !== '') out.push(current);
    current = word.length > chars ? `${word.slice(0, chars - 1)}…` : word;
  }
  if (current !== '') out.push(current);
  if (out.length <= lines) return out;
  const kept = out.slice(0, lines);
  kept[lines - 1] = `${(kept[lines - 1] ?? '').slice(0, chars - 1)}…`;
  return kept;
}

function labelSvg(id: string, note: string, text: string): Buffer {
  const lines = wrap(text)
    .map((line, i) => `<text x="4" y="${String(36 + i * 15)}">${escapeXml(line)}</text>`)
    .join('');
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(CELL_WIDTH)}" height="${String(LABEL_HEIGHT)}">` +
      `<style>text{font-family:Arial,Helvetica,sans-serif;font-size:13px;fill:#222}` +
      `.id{font-weight:bold;font-size:15px}.note{fill:#a33}</style>` +
      `<text class="id" x="4" y="17">${escapeXml(id)}</text>` +
      `<text class="note" x="${String(CELL_WIDTH - 4)}" y="17" text-anchor="end">${escapeXml(note)}</text>` +
      `${lines}</svg>`,
  );
}

function placeholderSvg(label: string, color: string): Buffer {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(THUMB_WIDTH)}" height="${String(THUMB_HEIGHT)}">` +
      `<rect width="100%" height="100%" fill="${color}"/>` +
      `<text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" ` +
      `style="font-family:Arial,Helvetica,sans-serif;font-size:22px;fill:#fff">${escapeXml(label)}</text></svg>`,
  );
}

/** Miniatura encajada en THUMB_WIDTH × THUMB_HEIGHT, sin recortar ni ampliar. */
async function fitThumbnail(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .resize(THUMB_WIDTH, THUMB_HEIGHT, {
      fit: 'contain',
      withoutEnlargement: true,
      background: BACKGROUND,
    })
    .png()
    .toBuffer();
}

export interface SheetCell {
  id: string;
  state: 'image' | 'illustration' | 'error';
}

/**
 * Genera la hoja PNG de los hechos. `getImage` descarga la miniatura; si falla,
 * la celda lo indica en rojo y la hoja se genera igual.
 */
export async function buildSheet(
  facts: readonly Pick<Fact, 'id' | 'text' | 'image'>[],
  getImage: (url: string) => Promise<Buffer>,
): Promise<{ png: Buffer; cells: SheetCell[] }> {
  const rows = Math.max(1, Math.ceil(facts.length / COLUMNS));
  const width = COLUMNS * CELL_WIDTH + (COLUMNS + 1) * GAP;
  const height = rows * CELL_HEIGHT + (rows + 1) * GAP;
  const layers: OverlayOptions[] = [];
  const cells: SheetCell[] = [];

  for (const [index, fact] of facts.entries()) {
    const left = GAP + (index % COLUMNS) * (CELL_WIDTH + GAP);
    const top = GAP + Math.floor(index / COLUMNS) * (CELL_HEIGHT + GAP);
    let thumb: Buffer;
    let note: string;
    let state: SheetCell['state'] = 'image';
    if (fact.image === null) {
      thumb = placeholderSvg('Ilustración', '#8a7f6a');
      note = 'sin imagen';
      state = 'illustration';
    } else {
      try {
        thumb = await fitThumbnail(await getImage(thumbnailUrl(fact.image)));
        note = fact.image.source;
      } catch (error) {
        thumb = placeholderSvg('No se puede descargar', '#a33');
        note = (error as Error).message.slice(0, 30);
        state = 'error';
      }
    }
    const meta = await sharp(thumb).metadata();
    layers.push({
      input: thumb,
      left: left + Math.floor((THUMB_WIDTH - (meta.width ?? THUMB_WIDTH)) / 2),
      top: top + Math.floor((THUMB_HEIGHT - (meta.height ?? THUMB_HEIGHT)) / 2),
    });
    layers.push({ input: labelSvg(fact.id, note, fact.text), left, top: top + THUMB_HEIGHT });
    cells.push({ id: fact.id, state });
  }

  const png = await sharp({ create: { width, height, channels: 4, background: BACKGROUND } })
    .composite(layers)
    .png()
    .toBuffer();
  return { png, cells };
}
