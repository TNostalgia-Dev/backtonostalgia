import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { buildSheet, COLUMNS, thumbnailUrl, wrap } from './sheet.ts';

const image = (page: string, download = 'https://upload.wikimedia.org/a/ab/Foto.jpg') => ({
  source: 'commons' as const,
  page_url: page,
  download_url: download,
  author: 'Autora',
  license: 'CC BY-SA 4.0',
  license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  alt: 'Foto',
});

async function photo(width: number, height: number): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: 10, g: 90, b: 200 } } })
    .png()
    .toBuffer();
}

describe('thumbnailUrl', () => {
  it('pide a Commons la miniatura de 320 px', () => {
    expect(thumbnailUrl(image('https://commons.wikimedia.org/wiki/File:Peral1888.jpg'))).toBe(
      'https://commons.wikimedia.org/wiki/Special:FilePath/Peral1888.jpg?width=320',
    );
  });

  it('reconoce un fichero de Commons por su URL de descarga (Openverse)', () => {
    expect(
      thumbnailUrl(
        image(
          'https://commons.wikimedia.org/w/index.php?curid=1',
          'https://upload.wikimedia.org/wikipedia/commons/5/54/Bachata_Rosa_440.jpg',
        ),
      ),
    ).toBe('https://commons.wikimedia.org/wiki/Special:FilePath/Bachata_Rosa_440.jpg?width=320');
  });

  it('usa la URL de descarga si la imagen no está en Commons', () => {
    expect(thumbnailUrl(image('https://www.flickr.com/x', 'https://cdn.ejemplo.org/f.jpg'))).toBe(
      'https://cdn.ejemplo.org/f.jpg',
    );
  });
});

describe('wrap', () => {
  it('parte en líneas y corta con "…" lo que no cabe', () => {
    expect(wrap('uno dos tres cuatro', 8, 2)).toEqual(['uno dos', 'tres…']);
  });
});

describe('buildSheet', () => {
  it('pone una celda por hecho y marca "Ilustración" los que no tienen imagen', async () => {
    const facts = [
      {
        id: '1985-01',
        text: 'Hecho con foto apaisada',
        image: image('https://commons.wikimedia.org/wiki/File:A.jpg'),
      },
      { id: '1985-02', text: 'Hecho sin imagen', image: null },
      ...Array.from({ length: COLUMNS }, (_, i) => ({
        id: `1985-${String(i + 3).padStart(2, '0')}`,
        text: 'Otro hecho con foto vertical',
        image: image(`https://commons.wikimedia.org/wiki/File:B${String(i)}.jpg`),
      })),
    ];
    const wide = await photo(900, 300);
    const tall = await photo(200, 600);
    const { png, cells } = await buildSheet(facts, (url) =>
      Promise.resolve(url.includes('File') || url.includes('FilePath/A') ? wide : tall),
    );
    expect(cells.map((c) => c.state)).toEqual([
      'image',
      'illustration',
      ...Array.from({ length: COLUMNS }, () => 'image'),
    ]);
    const meta = await sharp(png).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBeGreaterThan(COLUMNS * 320);
    // 7 hechos en 5 columnas: dos filas.
    expect(meta.height).toBeGreaterThan(2 * 240);
  });

  it('marca en rojo la celda cuya imagen no se puede descargar y sigue', async () => {
    const facts = [
      {
        id: '1985-01',
        text: 'Falla',
        image: image('https://commons.wikimedia.org/wiki/File:A.jpg'),
      },
    ];
    const { cells } = await buildSheet(facts, () => Promise.reject(new Error('HTTP 404')));
    expect(cells).toEqual([{ id: '1985-01', state: 'error' }]);
  });
});
