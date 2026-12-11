// 13.1 Un día completo contra Supabase local: tres preguntas con sus
// revelados, el viaje, compartir y volver a ver los resultados.
// Contenido: e2e/fixtures/day.json (cargado en global-setup.ts).
import { expect as baseExpect, test, type Page } from '@playwright/test';

// Casi cada paso espera una respuesta del servidor. Con varios workers a la
// vez, el Supabase local tarda a veces varios segundos por llamada (medido:
// hasta 3 s en submit_answer y otros 3 s en suggest_answer, así que "No está
// en la lista" llegó a tardar 6,6 s), más que los 5 s por defecto.
const expect = baseExpect.configure({ timeout: 15_000 });

test.use({
  // Sin animaciones: las estrellas y "Viajar" salen a la vez y no hay salto.
  reducedMotion: 'reduce',
  permissions: ['clipboard-read', 'clipboard-write'],
});

test.beforeEach(async ({ page }) => {
  // Reloj controlable: el tiempo corre normal y se adelanta para cerrar cada
  // pregunta (ya no hay botón "Terminar"). El servidor acepta el cierre.
  await page.clock.install();
  // Compartir debe copiar al portapapeles para poder comprobar el texto.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
  });
});

const answerBox = (page: Page) => page.getByRole('textbox', { name: 'Tu respuesta' });

/** Contador de respuestas aceptadas del dock: no hay lista durante la pregunta. */
const counter = (page: Page) => page.getByText(/^\d+ respuestas?$/);

/** Deja pasar el minuto de la pregunta: se cierra sola y se revela. */
const timeUp = (page: Page) => page.clock.fastForward('01:05');

/** Juega la pregunta actual: espera a que acabe la lectura, responde y deja pasar el tiempo. */
async function playQuestion(page: Page, prompt: string, answers: string[]) {
  await expect(page.getByRole('heading', { level: 2, name: prompt })).toBeVisible();
  await expect(answerBox(page)).toBeEnabled();
  for (const [index, typed] of answers.entries()) {
    await answerBox(page).fill(typed);
    await answerBox(page).press('Enter');
    await expect(counter(page)).toHaveText(
      `${String(index + 1)} ${index === 0 ? 'respuesta' : 'respuestas'}`,
    );
  }
  await timeUp(page);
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

test('un alias se acepta a la primera y luego es repetida', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Jugar' }).click();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Cosas que puedes llevar en el bolsillo' }),
  ).toBeVisible();
  await expect(answerBox(page)).toBeEnabled();

  // El alias puntúa al primer envío y sin sugerencia (durante la pregunta no
  // hay lista: la forma principal se ve en el revelado, al final).
  await answerBox(page).fill('telefono movil');
  await answerBox(page).press('Enter');
  await expect(counter(page)).toHaveText('1 respuesta');
  await expect(page.getByRole('status').filter({ hasText: '¡Dentro!' })).toBeVisible();
  await expect(page.getByRole('button', { name: '¿Querías decir Móvil?' })).toHaveCount(0);
  await expect(answerBox(page)).toHaveValue('');

  // El alias de una respuesta ya dada es repetida.
  await answerBox(page).fill('telefono movil');
  await answerBox(page).press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Ya la tienes' })).toBeVisible();

  // Puntúa una sola vez: Móvil (1).
  await expect(page.getByRole('button', { name: 'Terminar' })).toHaveCount(0);
  await timeUp(page);
  await expect(total(page)).toHaveText('+1 punto · 1 año atrás');
  await expect(page.getByRole('list', { name: 'Tus respuestas' })).toContainText('Móvil');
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
  await playQuestion(page, 'Cosas que puedes llevar en el bolsillo', ['movil', 'DEDAL']);
  await expect(total(page)).toHaveText('+11 puntos · 11 años atrás');
  await expect(page.getByText('¡Encontraste la Reliquia!')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Tus respuestas' })).toContainText('Dedal');
  await page.getByRole('button', { name: 'Viajar' }).click();

  // Pregunta 2: una inválida (no cuenta) + Rojo (1) + Ocre (5) = 6
  await expect(answerBox(page)).toBeEnabled();
  await answerBox(page).fill('nevera');
  await answerBox(page).press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'No está en la lista' })).toBeVisible();
  await answerBox(page).fill('');
  await playQuestion(page, 'Colores', ['rojo', '  ocre ']);
  await expect(total(page)).toHaveText('+6 puntos · 6 años atrás');
  await expect(page.getByText(/La Reliquia era/)).toContainText('Bermellón');
  await page.getByRole('button', { name: 'Viajar' }).click();

  // Pregunta 3: sin respuestas = 0
  await playQuestion(page, 'Profesiones', []);
  await expect(total(page)).toHaveText('0 puntos');
  // Sin respuestas no hay viaje: el botón pasa a "Ver resultados" y no hay salto.
  await page.getByRole('button', { name: 'Ver resultados' }).click();

  // Pantalla final: 17 puntos
  const year = challengeYear - 17;
  await expect(page).toHaveURL(/\/resultados$/);
  await expect(page.getByLabel(`Has viajado a ${String(year)}`)).toBeVisible();
  await expect(page.getByText('Has retrocedido 17 años')).toBeVisible();
  // Escenario sin letrero; la partida está debajo, al hacer scroll.
  await expect(page.getByText('Back to Nostalgia', { exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Tu partida' }).click();
  await expect(page.getByRole('heading', { name: 'Tu partida 17 puntos' })).toBeInViewport();
  const breakdown = page.getByRole('list', { name: 'Desglose por pregunta' });
  await expect(breakdown).toContainText('Sin respuestas · La Reliquia era');
  await expect(breakdown).toContainText('Reliquia · +10');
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
