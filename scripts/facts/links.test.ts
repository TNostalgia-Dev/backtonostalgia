import { describe, expect, it } from 'vitest';
import { checkLinks, TITLES_PER_QUERY, wikipediaArticle, type LinkChecker } from './links.ts';

interface Page {
  title: string;
  missing?: boolean;
  pageprops?: Record<string, unknown>;
}

/** Simula la API de MediaWiki con unas páginas y redirecciones fijas. */
function fakeChecker(
  pages: Page[],
  redirects: Record<string, string> = {},
  statuses: Record<string, number> = {},
): LinkChecker & { queries: string[] } {
  const queries: string[] = [];
  return {
    queries,
    getJson(url) {
      queries.push(url);
      const titles = (new URL(url).searchParams.get('titles') ?? '').split('|');
      const found = titles.map((title) => {
        const target = redirects[title] ?? title;
        return pages.find((p) => p.title === target) ?? { title: target, missing: true };
      });
      return Promise.resolve({
        query: {
          redirects: titles
            .filter((t) => redirects[t] !== undefined)
            .map((t) => ({ from: t, to: redirects[t] })),
          pages: found,
        },
      });
    },
    getStatus(url) {
      return Promise.resolve(statuses[url] ?? 200);
    },
  };
}

const link = (id: string, title: string) => ({
  id,
  more_info: `https://es.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`,
});

describe('wikipediaArticle', () => {
  it('saca el idioma y el título sin guiones bajos ni codificación', () => {
    expect(wikipediaArticle('https://es.wikipedia.org/wiki/Expo_%2792#Historia')).toEqual({
      lang: 'es',
      title: "Expo '92",
    });
  });

  it('devuelve null si el enlace no es de Wikipedia', () => {
    expect(wikipediaArticle('https://www.rtve.es/')).toBeNull();
  });
});

describe('checkLinks', () => {
  it('no da problemas si los artículos existen', async () => {
    const checker = fakeChecker([{ title: 'Isaac Peral' }]);
    const result = await checkLinks(checker, '1888.json', [link('1888-02', 'Isaac Peral')]);
    expect(result).toEqual({ issues: [], warnings: [] });
  });

  it('falla si el artículo no existe', async () => {
    const result = await checkLinks(fakeChecker([]), '1985.json', [link('1985-04', 'No existe')]);
    expect(result.issues.map((i) => i.message)).toEqual([
      '1985-04: no existe el artículo «No existe»',
    ]);
  });

  it('falla si el enlace es una página de desambiguación', async () => {
    const checker = fakeChecker([{ title: 'Mercurio', pageprops: { disambiguation: '' } }]);
    const result = await checkLinks(checker, '1901.json', [link('1901-03', 'Mercurio')]);
    expect(result.issues.map((i) => `${i.file} ${i.message}`)).toEqual([
      '1901.json 1901-03: «Mercurio» es una página de desambiguación',
    ]);
  });

  it('avisa, sin fallar, si el artículo es una redirección', async () => {
    const checker = fakeChecker([{ title: 'AVE' }], { 'Alta velocidad': 'AVE' });
    const result = await checkLinks(checker, '1992.json', [link('1992-02', 'Alta velocidad')]);
    expect(result.issues).toEqual([]);
    expect(result.warnings.map((w) => w.message)).toEqual([
      '1992-02: «Alta velocidad» redirige a «AVE»: comprueba que es el tema',
    ]);
  });

  it('falla si un enlace que no es de Wikipedia no responde 2xx', async () => {
    const url = 'https://www.ejemplo.es/pagina';
    const checker = fakeChecker([], {}, { [url]: 404 });
    const result = await checkLinks(checker, '2001.json', [{ id: '2001-01', more_info: url }]);
    expect(result.issues.map((i) => i.message)).toEqual(['2001-01: el enlace responde HTTP 404']);
  });

  it('consulta los títulos por lotes', async () => {
    const titles = Array.from({ length: TITLES_PER_QUERY + 1 }, (_, i) => `Tema ${String(i)}`);
    const checker = fakeChecker(titles.map((title) => ({ title })));
    const result = await checkLinks(
      checker,
      '1990.json',
      titles.map((title, i) => link(`1990-${String(i)}`, title)),
    );
    expect(result.issues).toEqual([]);
    expect(checker.queries).toHaveLength(2);
  });
});
