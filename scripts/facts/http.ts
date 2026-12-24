// Peticiones a las APIs de imágenes (design.md, decisión 7): de una en una,
// con una pausa mínima por servidor, User-Agent del proyecto y caché en disco
// para no repetir consultas entre ejecuciones. Si el servidor pide calma (429
// o 503), espera lo que diga Retry-After (o cada vez más) y lo reintenta.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface Fetcher {
  getJson(url: string): Promise<unknown>;
}

export class FetchFailure extends Error {
  override name = 'FetchFailure';
}

/** Variable para cambiar el User-Agent; Wikimedia pide un nombre de cliente y un contacto. */
export const USER_AGENT_ENV = 'BN_FACTS_USER_AGENT';
/** Por defecto, el contacto es la web pública del juego. */
export const DEFAULT_USER_AGENT =
  'BackToNostalgiaFactsBot/1.0 (https://backtonostalgia.vercel.app)';

export interface HttpFetcherOptions {
  userAgent: string;
  /** Carpeta de la caché; sin ella no se guarda nada. */
  cacheDir?: string;
  /** Pausa mínima entre dos peticiones al mismo servidor. */
  delayMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  /** Reintentos ante 429 o 503 antes de fallar. */
  retries?: number;
}

/** Espera que pide el servidor (Retry-After en segundos) o, si no lo dice, 30 s × intento. */
export function retryDelayMs(retryAfter: string | null, attempt: number): number {
  const seconds = retryAfter === null ? Number.NaN : Number(retryAfter);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : 30_000 * attempt;
}

/**
 * Petición con la pausa mínima por servidor y los reintentos ante 429 o 503.
 * Devuelve la última respuesta, sea cual sea su estado.
 */
function politeFetch({
  userAgent,
  delayMs = 1000,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now = Date.now,
  retries = 4,
}: HttpFetcherOptions): (url: string, accept: string) => Promise<Response> {
  const lastByHost = new Map<string, number>();
  return async (url, accept) => {
    const host = new URL(url).host;
    for (let attempt = 1; ; attempt++) {
      const wait = (lastByHost.get(host) ?? -Infinity) + delayMs - now();
      if (wait > 0) {
        await sleep(wait);
      }
      lastByHost.set(host, now());
      const response = await fetchImpl(url, {
        headers: { 'User-Agent': userAgent, Accept: accept },
      });
      const busy = response.status === 429 || response.status === 503;
      if (!busy || attempt > retries) return response;
      await sleep(retryDelayMs(response.headers.get('Retry-After'), attempt));
    }
  };
}

/** Descarga de imágenes (content:facts:push) con la misma pausa y los mismos reintentos. */
export function createDownloader(options: HttpFetcherOptions): (url: string) => Promise<Buffer> {
  const request = politeFetch(options);
  return async (url) => {
    const response = await request(url, 'image/*');
    if (!response.ok) {
      throw new FetchFailure(`No se puede descargar ${url}: HTTP ${String(response.status)}`);
    }
    return Buffer.from(await response.arrayBuffer());
  };
}

/** Estado HTTP de una página (content:facts:verify), con la misma pausa y los mismos reintentos. */
export function createStatusChecker(options: HttpFetcherOptions): (url: string) => Promise<number> {
  const request = politeFetch(options);
  return async (url) => {
    const response = await request(url, 'text/html');
    await response.body?.cancel();
    return response.status;
  };
}

export function createHttpFetcher(options: HttpFetcherOptions): Fetcher {
  const { cacheDir } = options;
  const request = politeFetch(options);

  async function fromCache(file: string | null): Promise<unknown> {
    if (file === null) return undefined;
    try {
      return JSON.parse(await readFile(file, 'utf8')) as unknown;
    } catch {
      return undefined;
    }
  }

  return {
    async getJson(url) {
      const file =
        cacheDir === undefined
          ? null
          : path.join(
              cacheDir,
              `${createHash('sha256').update(url).digest('hex').slice(0, 32)}.json`,
            );
      const cached = await fromCache(file);
      if (cached !== undefined) {
        return cached;
      }
      const response = await request(url, 'application/json');
      if (!response.ok) {
        throw new FetchFailure(`${url}: HTTP ${String(response.status)}`);
      }
      const data = (await response.json()) as unknown;
      // MediaWiki responde 200 con { error } cuando está saturada: eso no se guarda.
      const apiError = typeof data === 'object' && data !== null && 'error' in data;
      if (file !== null && cacheDir !== undefined && !apiError) {
        await mkdir(cacheDir, { recursive: true });
        await writeFile(file, JSON.stringify(data), 'utf8');
      }
      return data;
    },
  };
}
