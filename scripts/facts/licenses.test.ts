import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createDownloader, createHttpFetcher, FetchFailure } from './http.ts';
import { commonsLicense, openverseLicense, stripHtml } from './licenses.ts';

describe('commonsLicense', () => {
  it.each([
    [
      { License: 'cc-by-sa-4.0' },
      'CC BY-SA 4.0',
      'https://creativecommons.org/licenses/by-sa/4.0/',
    ],
    [
      { License: 'cc-by-sa-3.0' },
      'CC BY-SA 3.0',
      'https://creativecommons.org/licenses/by-sa/3.0/',
    ],
    [{ License: 'cc-by-2.0' }, 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'],
    [
      { License: 'cc-by-sa-3.0-es' },
      'CC BY-SA 3.0 ES',
      'https://creativecommons.org/licenses/by-sa/3.0/es/',
    ],
    [
      { License: 'cc-by-sa-3.0-igo' },
      'CC BY-SA 3.0 IGO',
      'https://creativecommons.org/licenses/by-sa/3.0/igo/',
    ],
    [
      { LicenseShortName: 'CC BY 3.0 IGO' },
      'CC BY 3.0 IGO',
      'https://creativecommons.org/licenses/by/3.0/igo/',
    ],
    [{ License: 'pd' }, 'Dominio público', 'https://creativecommons.org/publicdomain/mark/1.0/'],
    [{ License: 'cc0' }, 'CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
    [
      { LicenseShortName: 'Public domain' },
      'Dominio público',
      'https://creativecommons.org/publicdomain/mark/1.0/',
    ],
    [
      { LicenseShortName: 'CC BY-SA 2.5' },
      'CC BY-SA 2.5',
      'https://creativecommons.org/licenses/by-sa/2.5/',
    ],
  ])('%j → %s', (meta, license, url) => {
    expect(commonsLicense(meta)).toEqual({ license, license_url: url });
  });

  it.each([
    { License: 'cc-by-nc-2.0' },
    { License: 'cc-by-nc-sa-3.0' },
    { License: 'cc-by-nd-4.0' },
    { License: 'gfdl' },
    { License: 'fal' },
    { LicenseShortName: 'CC BY-NC 2.0' },
    {},
    { License: 'cc-by-sa-4.0', NonFree: 'true' },
  ])('descarta %j', (meta) => {
    expect(commonsLicense(meta)).toBeNull();
  });
});

describe('openverseLicense', () => {
  it('normaliza las licencias admitidas', () => {
    expect(openverseLicense('by-sa', '2.0')?.license).toBe('CC BY-SA 2.0');
    expect(openverseLicense('by', '4.0')?.license).toBe('CC BY 4.0');
    expect(openverseLicense('cc0', '1.0')?.license).toBe('CC0 1.0');
    expect(openverseLicense('pdm', '1.0')?.license).toBe('Dominio público');
  });

  it('descarta NC, ND y las CC BY sin versión', () => {
    expect(openverseLicense('by-nc', '2.0')).toBeNull();
    expect(openverseLicense('by-nd', '4.0')).toBeNull();
    expect(openverseLicense('by', null)).toBeNull();
  });
});

describe('stripHtml', () => {
  it('deja el texto visible y quita los bloques ocultos', () => {
    expect(stripHtml('<bdi><a href="x"><span title="y">Vincent van Gogh</span></a></bdi>')).toBe(
      'Vincent van Gogh',
    );
    expect(stripHtml('<i>Foto</i><div style="display: none;">label QS:L</div> &amp; más')).toBe(
      'Foto & más',
    );
  });
});

describe('createHttpFetcher', () => {
  function okResponse(data: unknown) {
    return Promise.resolve(new Response(JSON.stringify(data), { status: 200 }));
  }

  it('envía el User-Agent, guarda en caché y no repite la petición', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'bn-cache-'));
    try {
      const fetchImpl = vi.fn((_url: string | URL | Request, init?: RequestInit) => {
        expect((init?.headers as Record<string, string>)['User-Agent']).toBe('Bot/1.0 (contacto)');
        return okResponse({ ok: 1 });
      });
      const fetcher = createHttpFetcher({
        userAgent: 'Bot/1.0 (contacto)',
        cacheDir: dir,
        fetchImpl: fetchImpl,
      });
      expect(await fetcher.getJson('https://example.org/a')).toEqual({ ok: 1 });
      expect(await fetcher.getJson('https://example.org/a')).toEqual({ ok: 1 });
      expect(fetchImpl).toHaveBeenCalledOnce();
      expect(await readdir(dir)).toHaveLength(1);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('no guarda en caché una respuesta de error de la API', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'bn-cache-'));
    try {
      const fetchImpl = vi.fn(() => okResponse({ error: { code: 'cirrussearch-too-busy-error' } }));
      const fetcher = createHttpFetcher({ userAgent: 'Bot/1.0', cacheDir: dir, fetchImpl });
      await fetcher.getJson('https://example.org/a');
      await fetcher.getJson('https://example.org/a');
      expect(fetchImpl).toHaveBeenCalledTimes(2);
      expect(await readdir(dir)).toHaveLength(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('ante un 429 espera lo que pide Retry-After y reintenta', async () => {
    const waits: number[] = [];
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': '7' } }))
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: 1 }), { status: 200 }));
    const fetcher = createHttpFetcher({
      userAgent: 'Bot/1.0',
      delayMs: 0,
      fetchImpl,
      sleep: (ms) => {
        waits.push(ms);
        return Promise.resolve();
      },
    });
    expect(await fetcher.getJson('https://example.org/a')).toEqual({ ok: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(waits).toEqual([7000, 60_000]);
  });

  it('falla tras agotar los reintentos', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(new Response('', { status: 429 })));
    const fetcher = createHttpFetcher({
      userAgent: 'Bot/1.0',
      delayMs: 0,
      retries: 2,
      fetchImpl,
      sleep: () => Promise.resolve(),
    });
    await expect(fetcher.getJson('https://example.org/a')).rejects.toThrow('HTTP 429');
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('no reintenta otros errores', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(new Response('', { status: 404 })));
    const fetcher = createHttpFetcher({ userAgent: 'Bot/1.0', delayMs: 0, fetchImpl });
    await expect(fetcher.getJson('https://example.org/a')).rejects.toThrow('HTTP 404');
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it('espera entre dos peticiones al mismo servidor', async () => {
    let clock = 0;
    const sleep = vi.fn((ms: number) => {
      clock += ms;
      return Promise.resolve();
    });
    const fetcher = createHttpFetcher({
      userAgent: 'Bot',
      delayMs: 700,
      fetchImpl: () => okResponse({}),
      sleep,
      now: () => clock,
    });
    await fetcher.getJson('https://example.org/a');
    await fetcher.getJson('https://example.org/b');
    await fetcher.getJson('https://otro.org/c');
    expect(sleep).toHaveBeenCalledOnce();
    expect(sleep).toHaveBeenCalledWith(700);
  });

  it('falla con el código HTTP', async () => {
    const fetcher = createHttpFetcher({
      userAgent: 'Bot',
      fetchImpl: () => Promise.resolve(new Response('', { status: 403 })),
    });
    await expect(fetcher.getJson('https://example.org/a')).rejects.toBeInstanceOf(FetchFailure);
  });
});

describe('createDownloader', () => {
  it('descarga la imagen y reintenta ante un 429', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': '1' } }))
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3])));
    const waits: number[] = [];
    const download = createDownloader({
      userAgent: 'Bot/1.0',
      delayMs: 0,
      fetchImpl,
      sleep: (ms) => {
        waits.push(ms);
        return Promise.resolve();
      },
    });
    expect([...(await download('https://upload.wikimedia.org/a.jpg'))]).toEqual([1, 2, 3]);
    expect(waits).toEqual([1000]);
    expect(fetchImpl.mock.calls[0]?.[1]?.headers).toMatchObject({ 'User-Agent': 'Bot/1.0' });
  });

  it('lanza si la descarga falla', async () => {
    const download = createDownloader({
      userAgent: 'Bot/1.0',
      delayMs: 0,
      fetchImpl: () => Promise.resolve(new Response('', { status: 404 })),
    });
    await expect(download('https://upload.wikimedia.org/a.jpg')).rejects.toThrow(FetchFailure);
  });
});
