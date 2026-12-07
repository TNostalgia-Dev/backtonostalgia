import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readYear, writeYear } from './load.ts';
import { applyAction, parseAction, ReviewFailure } from './reviewActions.ts';
import { escapeHtml, renderReviewPage } from './reviewPage.ts';
import { isReviewed, type Fact } from './schema.ts';

let dir: string;

const IMAGE = {
  source: 'wikidata' as const,
  page_url: 'https://commons.wikimedia.org/wiki/File:A.jpg',
  download_url: 'https://upload.wikimedia.org/a.jpg',
  author: 'Autora',
  license: 'CC BY-SA 4.0',
  license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  alt: 'Foto del estadio',
};

function fact(id: string, overrides: Partial<Fact> = {}): Fact {
  return {
    id,
    text: `Hecho ${id}`,
    category: 'deporte',
    scope: 'espana',
    more_info: `https://es.wikipedia.org/wiki/${id}`,
    image: IMAGE,
    ...overrides,
  };
}

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'bn-review-'));
  await writeYear(dir, { year: 1953, facts: [fact('1953-01'), fact('1953-02', { image: null })] });
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function stored(id: string): Promise<Fact | undefined> {
  return (await readYear(dir, 1953)).facts.find((f) => f.id === id);
}

describe('acciones de revisión', () => {
  it('aprobar escribe la huella de revisión en el fichero del año', async () => {
    await applyAction(dir, { action: 'approve', year: 1953, id: '1953-01' });
    const f = await stored('1953-01');
    expect(f?.reviewed).toMatch(/^[0-9a-f]{64}$/);
    expect(f !== undefined && isReviewed(f)).toBe(true);
  });

  it('se puede aprobar un hecho con la ilustración', async () => {
    await applyAction(dir, { action: 'approve', year: 1953, id: '1953-02' });
    const f = await stored('1953-02');
    expect(f !== undefined && isReviewed(f)).toBe(true);
  });

  it('rechazar la imagen la apunta en rejected_images y deja el hecho sin imagen y pendiente', async () => {
    await applyAction(dir, { action: 'approve', year: 1953, id: '1953-01' });
    await applyAction(dir, { action: 'reject-image', year: 1953, id: '1953-01' });
    const f = await stored('1953-01');
    expect(f?.image).toBeNull();
    expect(f?.rejected_images).toEqual([IMAGE.page_url]);
    expect(f !== undefined && isReviewed(f)).toBe(false);
  });

  it('rechazar el hecho lo borra del fichero', async () => {
    await applyAction(dir, { action: 'reject-fact', year: 1953, id: '1953-02' });
    expect((await readYear(dir, 1953)).facts.map((f) => f.id)).toEqual(['1953-01']);
  });

  it('cambiar el texto alternativo de un hecho aprobado lo devuelve a pendiente', async () => {
    await applyAction(dir, { action: 'approve', year: 1953, id: '1953-01' });
    await applyAction(dir, {
      action: 'alt',
      year: 1953,
      id: '1953-01',
      alt: 'Estadio lleno de público',
    });
    const f = await stored('1953-01');
    expect(f?.image?.alt).toBe('Estadio lleno de público');
    expect(f !== undefined && isReviewed(f)).toBe(false);
  });

  it('cambiar el texto de un hecho aprobado lo devuelve a pendiente', async () => {
    await applyAction(dir, { action: 'approve', year: 1953, id: '1953-01' });
    const file = await readYear(dir, 1953);
    await writeYear(dir, {
      ...file,
      facts: file.facts.map((f) => (f.id === '1953-01' ? { ...f, text: 'Texto corregido' } : f)),
    });
    const f = await stored('1953-01');
    expect(f !== undefined && isReviewed(f)).toBe(false);
  });

  it('falla con un hecho que no existe o sin imagen que rechazar', async () => {
    await expect(
      applyAction(dir, { action: 'approve', year: 1953, id: '1953-09' }),
    ).rejects.toBeInstanceOf(ReviewFailure);
    await expect(
      applyAction(dir, { action: 'reject-image', year: 1953, id: '1953-02' }),
    ).rejects.toBeInstanceOf(ReviewFailure);
  });
});

describe('parseAction', () => {
  it('valida las acciones', () => {
    expect(parseAction({ action: 'approve', year: 1953, id: '1953-01' })).toEqual({
      action: 'approve',
      year: 1953,
      id: '1953-01',
    });
    expect(parseAction({ action: 'alt', year: 1953, id: '1953-01', alt: ' Hola ' })).toMatchObject({
      alt: 'Hola',
    });
    expect(() => parseAction({ action: 'alt', year: 1953, id: '1953-01', alt: ' ' })).toThrow(
      ReviewFailure,
    );
    expect(() => parseAction({ action: 'borrar', year: 1953, id: 'x' })).toThrow(ReviewFailure);
    expect(() => parseAction({ action: 'approve', year: '1953', id: 'x' })).toThrow(ReviewFailure);
    expect(() => parseAction(null)).toThrow(ReviewFailure);
  });
});

describe('renderReviewPage', () => {
  it('muestra cada hecho con su texto, enlace, imagen o "Ilustración", licencia y avisos', () => {
    const html = renderReviewPage(
      [
        {
          year: 1953,
          facts: [fact('1953-01'), fact('1953-02', { image: null, text: 'Termina la guerra <b>' })],
        },
      ],
      'Revisión 1950–1959',
    );
    expect(html).toContain('Hecho 1953-01');
    expect(html).toContain('https://es.wikipedia.org/wiki/1953-01');
    expect(html).toContain('src="https://upload.wikimedia.org/a.jpg"');
    expect(html).toContain('CC BY-SA 4.0');
    expect(html).toContain('Ilustración: deporte');
    expect(html).toContain('contiene &quot;guerra&quot;');
    expect(html).toContain('Termina la guerra &lt;b&gt;');
    expect(html).toContain('2 pendientes de revisión');
  });

  it('escapa el HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
});
