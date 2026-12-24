// Prepara una imagen para publicarla (spec year-facts, "Imagen sin recortar";
// design.md, decisión 3): orienta según su EXIF, la reduce a un máximo de
// 960 × 960 conservando la proporción, sin recortar ni ampliar, y la convierte
// a WebP. La ruta lleva un hash del resultado: es inmutable y dos cargas con la
// misma imagen dan la misma ruta.
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const MAX_SIZE = 960;
export const WEBP_QUALITY = 75;

export interface PreparedImage {
  /** Ruta dentro del bucket: AAAA/<id>-<hash8>.webp */
  path: string;
  data: Buffer;
  width: number;
  height: number;
}

export async function prepareImage(input: Buffer, factId: string): Promise<PreparedImage> {
  // failOn 'error': algunos JPEG de Commons llevan avisos de libjpeg («Invalid SOS
  // parameters for sequential JPEG») y se decodifican bien; solo los errores paran.
  const { data, info } = await sharp(input, { failOn: 'error' })
    .rotate()
    .resize(MAX_SIZE, MAX_SIZE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer({ resolveWithObject: true });
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 8);
  return {
    path: `${factId.slice(0, 4)}/${factId}-${hash}.webp`,
    data,
    width: info.width,
    height: info.height,
  };
}
