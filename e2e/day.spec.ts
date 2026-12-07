// 13.1 Un día completo contra Supabase local: tres preguntas con sus
// revelados, el viaje, compartir y volver a ver los resultados.
// Contenido: e2e/fixtures/day.json (cargado en global-setup.ts).
import { expect, test, type Page } from '@playwright/test';

test.use({
  // Sin animación del viaje, para no esperar al contador.
  reducedMotion: 'reduce',
  permissions: ['clipboard-read', 'clipboard-write'],
});

test.beforeEach(async ({ page }) => {
  // Compartir debe copiar al portapapeles para poder comprobar el texto.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
  });
});

const answerBox = (page: Page) => page.getByRole('textbox', { name: 'Tu respuesta' });

/** Juega la pregunta actual: espera a que acabe la lectura, responde y termina. */
async function playQuestion(page: Page, prompt: string, answers: [typed: string, label: string][]) {
  await expect(page.getByRole('heading', { level: 2, name: prompt })).toBeVisible();
  await expect(answerBox(page)).toBeEnabled({ timeout: 6000 });
  for (const [typed, label] of answers) {
    await answerBox(page).fill(typed);
    await answerBox(page).press('Enter');
    await expect(page.getByRole('list', { name: 'Respuestas aceptadas' })).toContainText(label);
  }
  await page.getByRole('button', { name: 'Terminar' }).click();
}

const total = (page: Page) => page.getByLabel(/^Total de la pregunta:/);

/** Claves de sesión de supabase-js en localStorage (sb-<ref>-auth-token). */
const sessionKeys = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('sb-')));

test('la primera visita no crea identidad hasta pulsar "Jugar"', async ({ page }) => {
  const signups: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/signup')) signups.push(request.url());
  });

  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Jugar' })).toBeVisible();
  // Sin "Jugar", /jugar vuelve a la portada sin arrancar nada.
  await page.goto('/jugar');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: 'Jugar' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(signups).toEqual([]);
  expect(await sessionKeys(page)).toEqual([]);

  await page.getByRole('link', { name: 'Jugar' }).click();
  await expect(answerBox(page)).toBeVisible();
  expect(signups).toHaveLength(1);
  expect(await sessionKeys(page)).toHaveLength(1);
});

test('un alias sugiere su forma principal, se acepta al enviarla y luego es repetida', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Jugar' }).click();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Cosas que puedes llevar en el bolsillo' }),
  ).toBeVisible();
  await expect(answerBox(page)).toBeEnabled({ timeout: 6000 });

  // El alias no se acepta solo: el campo pasa a la forma principal con la sugerencia.
  await answerBox(page).fill('telefono movil');
  await answerBox(page).press('Enter');
  await expect(answerBox(page)).toHaveValue('Móvil');
  await expect(page.getByRole('button', { name: '¿Querías decir Móvil?' })).toBeVisible();
  await expect(page.getByText('No está en la lista')).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Respuestas aceptadas' })).not.toContainText('Móvil');

  // Al enviar la forma principal, se acepta con ese nombre.
  await answerBox(page).press('Enter');
  await expect(page.getByRole('list', { name: 'Respuestas aceptadas' })).toContainText('Móvil');

  // El alias de una respuesta ya dada es repetida.
  await answerBox(page).fill('telefono movil');
  await answerBox(page).press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Ya la tienes' })).toBeVisible();

  // Puntúa una sola vez: Móvil (1).
  await page.getByRole('button', { name: 'Terminar' }).click();
  await expect(total(page)).toHaveText('+1 punto');
});

test('un día completo: tres preguntas, revelados, viaje, compartir y volver a ver los resultados', async ({
  page,
}) => {
  // Tres preguntas con sus esperas de lectura, el viaje y una recarga.
  test.slow();
  const challengeYear = Number((process.env.E2E_CHALLENGE_DATE ?? '').slice(0, 4));
  expect(challengeYear).toBeGreaterThan(2000);

  await page.goto('/');
  // "Jugar" empieza la pregunta 1 directamente, sin pantalla intermedia.
  await page.getByRole('link', { name: 'Jugar' }).click();

  // Pregunta 1: Móvil (1) + Dedal (Reliquia, 10) = 11
  await playQuestion(page, 'Cosas que puedes llevar en el bolsillo', [
    ['movil', 'Móvil'],
    ['DEDAL', 'Dedal'],
  ]);
  await expect(total(page)).toHaveText('+11 puntos');
  await expect(page.getByText('¡Encontraste la Reliquia!')).toBeVisible();
  await page.getByRole('button', { name: 'Siguiente' }).click();

  // Pregunta 2: una inválida (no cuenta) + Rojo (1) + Ocre (5) = 6
  await expect(answerBox(page)).toBeEnabled({ timeout: 6000 });
  await answerBox(page).fill('nevera');
  await answerBox(page).press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'No está en la lista' })).toBeVisible();
  await answerBox(page).fill('');
  await playQuestion(page, 'Colores', [
    ['rojo', 'Rojo'],
    ['  ocre ', 'Ocre'],
  ]);
  await expect(total(page)).toHaveText('+6 puntos');
  await expect(page.getByText(/La Reliquia era/)).toContainText('Bermellón');
  await page.getByRole('button', { name: 'Siguiente' }).click();

  // Pregunta 3: sin respuestas = 0
  await playQuestion(page, 'Profesiones', []);
  await expect(total(page)).toHaveText('+0 puntos');
  await page.getByRole('button', { name: 'Viajar' }).click();

  // Pantalla final: 17 puntos
  const year = challengeYear - 17;
  await expect(page).toHaveURL(/\/resultados$/);
  await expect(page.getByLabel(`Has viajado a ${String(year)}`)).toBeVisible();
  await expect(page.getByText('Has retrocedido 17 años.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tu partida: 17 puntos' })).toBeVisible();
  // Hecho del año (e2e/fixtures/year-facts.json): uno de los dos, con su foto o
  // con la ilustración de su categoría, y "Más información".
  const factBox = page
    .getByRole('heading', { name: `Qué pasaba en ${String(year)}` })
    .locator('..');
  await expect(factBox).toBeVisible();
  await expect(
    factBox.getByRole('img', {
      name: /^(Péndulo colgado en el vestíbulo del museo|Ilustración: música)$/,
    }),
  ).toBeVisible();
  await expect(factBox.getByRole('link', { name: 'Más información' })).toBeVisible();
  const factText = (await factBox.locator('figcaption').innerText()).replace(
    /\s*Más información$/,
    '',
  );
  expect(factText).toMatch(/péndulo de Foucault|festival de música/);

  // Compartir: texto sin spoilers
  await page.getByRole('button', { name: 'Compartir' }).click();
  await expect(page.getByText('¡Copiado!')).toBeVisible();
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  // En Windows el portapapeles devuelve los saltos de línea como \r\n.
  expect(shared.split(/\r?\n/)).toEqual([
    `Back to Nostalgia #1 ⏪ ${String(year)} (−17 años)`,
    '🟨⬜',
    '🟪⬜',
    '➖',
    new URL(page.url()).origin,
  ]);
  expect(shared).not.toMatch(/Dedal|Móvil|Rojo|Ocre/);

  // Volver: /jugar lleva a la portada, que ya no ofrece jugar sino ver los mismos resultados
  await page.goto('/jugar');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: 'Jugar', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Ver tus resultados' }).click();
  await expect(page.getByLabel(`Has viajado a ${String(year)}`)).toBeVisible();

  await page.reload();
  await expect(page.getByLabel(`Has viajado a ${String(year)}`)).toBeVisible();
  // El hecho es fijo para la partida: tras recargar sale el mismo.
  await expect(page.locator('figcaption')).toContainText(factText);

  // Créditos: solo el hecho con foto, con su autor y su licencia.
  await page
    .getByRole('navigation', { name: 'Pie de página' })
    .getByRole('link', { name: 'Créditos' })
    .click();
  await expect(page).toHaveURL(/\/creditos$/);
  const decade = Math.floor(year / 10) * 10;
  await page.getByRole('combobox', { name: 'Década' }).selectOption(String(decade));
  const credits = page.getByRole('list', {
    name: `Fotos de ${String(decade)}–${String(decade + 9)}`,
  });
  await expect(credits).toContainText('péndulo de Foucault');
  await expect(credits).toContainText('Fotógrafa de prueba');
  await expect(credits.getByRole('link', { name: 'CC BY-SA 4.0' })).toBeVisible();
  await expect(credits).not.toContainText('festival de música');
});
