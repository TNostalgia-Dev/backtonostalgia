import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { MAX_SIZE, prepareImage } from './image.ts';

function picture(width: number, height: number): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: 200, g: 120, b: 40 } } })
    .jpeg()
    .toBuffer();
}

describe('prepareImage', () => {
  it('reduce una foto apaisada de 3000 × 1500 a 960 × 480, sin recortar', async () => {
    const prepared = await prepareImage(await picture(3000, 1500), '1987-04');
    expect([prepared.width, prepared.height]).toEqual([960, 480]);
    const meta = await sharp(prepared.data).metadata();
    expect(meta.format).toBe('webp');
    expect([meta.width, meta.height]).toEqual([960, 480]);
  });

  it('limita también la altura de una foto vertical', async () => {
    const prepared = await prepareImage(await picture(1000, 2000), '1987-04');
    expect([prepared.width, prepared.height]).toEqual([480, MAX_SIZE]);
  });

  it('no amplía una imagen pequeña', async () => {
    const prepared = await prepareImage(await picture(400, 300), '1987-04');
    expect([prepared.width, prepared.height]).toEqual([400, 300]);
  });

  it('da la misma ruta, con el año y el id, en dos ejecuciones', async () => {
    const input = await picture(3000, 1500);
    const first = await prepareImage(input, '1987-04');
    const second = await prepareImage(input, '1987-04');
    expect(first.path).toMatch(/^1987\/1987-04-[0-9a-f]{8}\.webp$/);
    expect(second.path).toBe(first.path);
  });
});
