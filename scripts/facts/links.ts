// Comprobación de los enlaces "Más información" (spec year-facts, "Comprobación
// de enlaces e imágenes"; cambio ampliar-hechos-por-ano, design.md, decisión 3).
// Los de Wikipedia se consultan por lotes con la API de MediaWiki de su idioma:
// falla si el artículo no existe o es una desambiguación y avisa si es una
// redirección. Los demás tienen que responder 2xx a un GET.
import type { Fact, FactsIssue } from './schema.ts';

export interface LinkChecker {
  getJson(url: string): Promise<unknown>;
  getStatus(url: string): Promise<number>;
}

export interface LinkCheck {
  issues: FactsIssue[];
  warnings: FactsIssue[];
}

/** Títulos por consulta: el máximo de la API para clientes sin permisos especiales. */
export const TITLES_PER_QUERY = 50;

const WIKIPEDIA_URL = /^https:\/\/([a-z-]+)\.(?:m\.)?wikipedia\.org\/wiki\/([^?#]+)/;

/** Idioma y título de un artículo de Wikipedia, o null si el enlace no es de Wikipedia. */
export function wikipediaArticle(url: string): { lang: string; title: string } | null {
  const match = WIKIPEDIA_URL.exec(url);
  if (match?.[1] === undefined || match[2] === undefined) return null;
  let title: string;
  try {
    title = decodeURIComponent(match[2]);
  } catch {
    title = match[2];
  }
  return { lang: match[1], title: title.replaceAll('_', ' ') };
}

interface QueryResponse {
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: {
      title: string;
      missing?: boolean;
      invalid?: boolean;
      pageprops?: Record<string, unknown>;
    }[];
  };
}

type ArticleState =
  | { kind: 'ok' }
  | { kind: 'missing' }
  | { kind: 'disambiguation' }
  | { kind: 'redirect'; to: string };

async function articleStates(
  checker: LinkChecker,
  lang: string,
  titles: readonly string[],
): Promise<Map<string, ArticleState>> {
  const states = new Map<string, ArticleState>();
  for (let start = 0; start < titles.length; start += TITLES_PER_QUERY) {
    const batch = titles.slice(start, start + TITLES_PER_QUERY);
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      prop: 'pageprops',
      ppprop: 'disambiguation',
      redirects: '1',
      titles: batch.join('|'),
    });
    const data = (await checker.getJson(
      `https://${lang}.wikipedia.org/w/api.php?${params.toString()}`,
    )) as QueryResponse;
    const normalized = new Map((data.query?.normalized ?? []).map((n) => [n.from, n.to]));
    const redirects = new Map((data.query?.redirects ?? []).map((r) => [r.from, r.to]));
    const pages = new Map((data.query?.pages ?? []).map((p) => [p.title, p]));
    for (const title of batch) {
      const canonical = normalized.get(title) ?? title;
      const target = redirects.get(canonical);
      const page = pages.get(target ?? canonical);
      if (page === undefined || page.missing === true || page.invalid === true) {
        states.set(title, { kind: 'missing' });
      } else if (page.pageprops?.disambiguation !== undefined) {
        states.set(title, { kind: 'disambiguation' });
      } else if (target !== undefined) {
        states.set(title, { kind: 'redirect', to: target });
      } else {
        states.set(title, { kind: 'ok' });
      }
    }
  }
  return states;
}

/** Comprueba los enlaces de los hechos de un año (el fichero se usa en los mensajes). */
export async function checkLinks(
  checker: LinkChecker,
  file: string,
  facts: readonly Pick<Fact, 'id' | 'more_info'>[],
): Promise<LinkCheck> {
  const issues: FactsIssue[] = [];
  const warnings: FactsIssue[] = [];
  const byLang = new Map<string, Set<string>>();
  for (const fact of facts) {
    const article = wikipediaArticle(fact.more_info);
    if (article !== null) {
      const titles = byLang.get(article.lang) ?? new Set<string>();
      titles.add(article.title);
      byLang.set(article.lang, titles);
    }
  }
  const states = new Map<string, ArticleState>();
  for (const [lang, titles] of byLang) {
    for (const [title, state] of await articleStates(checker, lang, [...titles])) {
      states.set(`${lang}:${title}`, state);
    }
  }

  for (const fact of facts) {
    const at = { file, path: `${fact.id}.more_info` };
    const article = wikipediaArticle(fact.more_info);
    if (article === null) {
      const status = await checker.getStatus(fact.more_info);
      if (status < 200 || status > 299) {
        issues.push({ ...at, message: `${fact.id}: el enlace responde HTTP ${String(status)}` });
      }
      continue;
    }
    const state = states.get(`${article.lang}:${article.title}`);
    switch (state?.kind) {
      case 'missing':
      case undefined:
        issues.push({ ...at, message: `${fact.id}: no existe el artículo «${article.title}»` });
        break;
      case 'disambiguation':
        issues.push({
          ...at,
          message: `${fact.id}: «${article.title}» es una página de desambiguación`,
        });
        break;
      case 'redirect':
        warnings.push({
          ...at,
          message: `${fact.id}: «${article.title}» redirige a «${state.to}»: comprueba que es el tema`,
        });
        break;
      case 'ok':
        break;
    }
  }
  return { issues, warnings };
}
