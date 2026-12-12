// 11.2 Sin rastreo de terceros (spec privacy-compliance): todas las peticiones
// de red van al dominio del juego o a su base de datos (Supabase).
import { expect, test, type Page } from '@playwright/test';

// Sin animaciones. El cielo y los neones, pintados por software en varios
// navegadores a la vez, se comían la CPU que necesita el Supabase local (en la
// máquina virtual de Docker): con 4 workers, de "Jugar" al campo de respuesta
// se pasaba de 1 s a 15-24 s. Las peticiones son las mismas con y sin
// movimiento (comprobado: las mismas 94 rutas en ambos casos).
test.use({ reducedMotion: 'reduce' });

const ROUTES = [
  '/',
  '/jugar',
  '/resultados',
  '/estadisticas',
  '/ranking',
  '/grupos',
  '/grupos/unirse/ABCDEF',
  '/cuenta',
  '/privacidad',
  '/no-existe',
];

function allowedHosts(baseURL: string | undefined): Set<string> {
  const supabase = process.env.E2E_SUPABASE_URL;
  if (baseURL === undefined || supabase === undefined || supabase === '') {
    throw new Error('Faltan baseURL o E2E_SUPABASE_URL (playwright.config.ts)');
  }
  return new Set([new URL(baseURL).host, new URL(supabase).host]);
}

/** Recoge las URL de todas las peticiones de la página (http/https/ws). */
function recordRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (request) => {
    urls.push(request.url());
  });
  page.on('websocket', (socket) => {
    urls.push(socket.url());
  });
  return urls;
}

function externalRequests(urls: string[], allowed: Set<string>): string[] {
  return urls.filter((url) => {
    const { protocol, host } = new URL(url);
    if (protocol === 'data:' || protocol === 'blob:') return false;
    return !allowed.has(host);
  });
}

test('todas las peticiones van al dominio del juego o a Supabase', async ({ page, baseURL }) => {
  // Recorre todas las pantallas esperando a que la red quede en reposo.
  test.slow();
  const allowed = allowedHosts(baseURL);
  const urls = recordRequests(page);

  // La identidad se crea al jugar: sin ella las pantallas no consultan Supabase.
  await page.goto('/');
  await page.getByRole('link', { name: 'Jugar' }).click();
  await expect(page.getByRole('textbox', { name: 'Tu respuesta' })).toBeVisible();

  for (const route of ROUTES) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    // Una interacción, para que también se desbloquee el audio.
    await page.locator('body').click({ position: { x: 5, y: 5 } });
  }

  expect(urls.length).toBeGreaterThan(0);
  expect(
    urls.some((url) => new URL(url).host === new URL(process.env.E2E_SUPABASE_URL!).host),
  ).toBe(true);
  expect(externalRequests(urls, allowed)).toEqual([]);
});

test('las tipografías se sirven desde el propio dominio', async ({ page, baseURL }) => {
  const fonts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fonts.push(request.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.every((url) => new URL(url).host === new URL(baseURL!).host)).toBe(true);
});

test('la política de privacidad está enlazada en el pie de cada pantalla', async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route);
    const link = page
      .getByRole('navigation', { name: 'Pie de página' })
      .getByRole('link', { name: 'Privacidad' });
    await expect(link).toHaveAttribute('href', '/privacidad');
  }
});
