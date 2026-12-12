// Grupos (cambio grupos, tarea 6.1), con dos jugadores en navegadores
// aislados: A crea "Curro" y comparte el enlace; B entra sin identidad y solo
// ve las respuestas de A tras terminar el reto; A expulsa a B y B ya no puede
// volver. Contenido: e2e/fixtures/day.json.
import { expect as baseExpect, test, type Page } from '@playwright/test';

// Cada paso espera al Supabase local, que con varios workers tarda a veces
// varios segundos por llamada (ver day.spec.ts).
const expect = baseExpect.configure({ timeout: 15_000 });

test.use({ reducedMotion: 'reduce' });

const answerBox = (page: Page) => page.getByRole('textbox', { name: 'Tu respuesta' });
const counter = (page: Page) => page.getByText(/^\d+ respuestas?$/);

/** Juega la pregunta actual y deja pasar el minuto para que se cierre. */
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
  await page.clock.fastForward('01:05');
}

/** Termina el reto del día: Móvil y Dedal en la primera pregunta. */
async function playDay(page: Page) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Jugar' }).click();
  await playQuestion(page, 'Cosas que puedes llevar en el bolsillo', ['movil', 'dedal']);
  await page.getByRole('button', { name: 'Viajar' }).click();
  await playQuestion(page, 'Colores', []);
  await page.getByRole('button', { name: 'Siguiente pregunta' }).click();
  await playQuestion(page, 'Profesiones', []);
  await page.getByRole('button', { name: 'Ver resultados' }).click();
  await expect(page).toHaveURL(/\/resultados$/);
}

const members = (page: Page) => page.getByRole('list', { name: 'Miembros' });
const todayRanking = (page: Page) => page.getByRole('list', { name: 'Ranking de hoy' });

test('crear, invitar, ver respuestas solo tras jugar y expulsar', async ({ page, browser }) => {
  // Dos retos completos y dos jugadores.
  test.slow();

  // A: sin compartir nativo, "Invitar" copia el enlace al portapapeles.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
  });
  await page.clock.install();
  await playDay(page);

  await page.goto('/grupos');
  await page.getByRole('button', { name: 'Crear grupo' }).click();
  await page.getByRole('textbox', { name: 'Nombre del grupo' }).fill('Curro');
  await page.getByRole('textbox', { name: 'Tu nombre en el grupo' }).fill('El Jefe');
  await page.getByRole('button', { name: 'Crear grupo' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Curro' })).toBeVisible();
  await expect(page).toHaveURL(/\/grupos\/\d+$/);
  await expect(page.getByText(/^[A-HJKMNP-Z]{3}-[A-HJKMNP-Z]{3}$/)).toBeVisible();

  await page.getByRole('button', { name: 'Invitar' }).click();
  await expect(page.getByText('Enlace copiado')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\/grupos\/unirse\/[A-HJKMNP-Z]{6}$/);
  const invite = new URL(link).pathname;

  // B: abre el enlace sin identidad, entra como "Lucía" y aún no ha jugado.
  const other = await browser.newContext({ reducedMotion: 'reduce' });
  try {
    const second = await other.newPage();
    await second.clock.install();
    await second.goto(invite);
    await expect(
      second.getByText('Te han invitado a un grupo de Back to Nostalgia.'),
    ).toBeVisible();
    await second.getByRole('button', { name: 'Continuar' }).click();
    await expect(second.getByText('Curro')).toBeVisible();
    await second.getByRole('textbox', { name: 'Tu nombre en el grupo' }).fill('Lucía');
    await second.getByRole('button', { name: 'Entrar en el grupo' }).click();
    await expect(second.getByRole('heading', { level: 1, name: 'Curro' })).toBeVisible();
    await expect(members(second)).toContainText('El Jefe');
    await expect(members(second)).toContainText('Lucía');

    await todayRanking(second)
      .getByRole('button', { name: /El Jefe/ })
      .click();
    await expect(second.getByText('Termina el reto de hoy para ver sus respuestas.')).toBeVisible();
    await expect(second.getByText('Dedal')).toHaveCount(0);

    // B juega el reto y ya ve las respuestas de A.
    const groupPath = new URL(second.url()).pathname;
    await playDay(second);
    await second.goto(groupPath);
    await todayRanking(second)
      .getByRole('button', { name: /El Jefe/ })
      .click();
    await expect(second.getByText('Dedal')).toBeVisible();

    // A expulsa a "Lucía", que ya no puede volver con el enlace.
    await page.reload();
    const lucia = members(page).getByRole('listitem').filter({ hasText: 'Lucía' });
    await lucia.getByRole('button', { name: 'Expulsar' }).click();
    await page.getByRole('button', { name: 'Sí, expulsar' }).click();
    await expect(members(page)).not.toContainText('Lucía');

    await second.goto(invite);
    await expect(second.getByText('No puedes entrar en este grupo.')).toBeVisible();
  } finally {
    await other.close();
  }
});
