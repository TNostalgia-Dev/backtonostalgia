// Ranking global (cambio ranking-global, tarea 7.1): sin nombre se invita a
// elegir uno; con nombre, el jugador aparece con sus puntos, y otro jugador no
// puede quitarle el nombre. Contenido: e2e/fixtures/day.json.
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

/** Termina el reto del día con 11 puntos: Móvil (1) y Dedal (10) en la primera pregunta. */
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

const nameField = (page: Page) => page.getByRole('textbox', { name: 'Nombre en el ranking' });

/** La fila propia de una lista del ranking. */
const myRow = (page: Page, list: string) =>
  page.getByRole('list', { name: list }).getByRole('listitem').filter({ hasText: '(tú)' });

test('sin nombre solo se invita a elegirlo; con nombre se ve el ranking con los puntos, y el nombre es único', async ({
  page,
  browser,
}) => {
  // Un reto completo, el ranking, la cuenta y un segundo jugador.
  test.slow();
  // Único por ejecución: la base de datos local conserva los nombres de otras.
  const name = `Viajero ${String(Date.now() % 100_000_000)}`;

  await page.clock.install();
  await playDay(page);

  await page.goto('/ranking');
  // Sin nombre, el servidor no manda la clasificación y no hay pestañas.
  await expect(page.getByText('Ponte un nombre para ver el ranking.')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Periodo' })).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Ranking de hoy' })).toHaveCount(0);

  await page.getByRole('link', { name: 'Elegir nombre' }).click();
  await expect(page).toHaveURL(/\/cuenta$/);
  await nameField(page).fill(name);
  await page.getByRole('button', { name: 'Guardar nombre' }).click();
  await expect(page.getByText(`Tu nombre en el ranking es ${name}.`)).toBeVisible();

  await page.goto('/ranking');
  await expect(page.getByRole('button', { name: 'Hoy' })).toHaveAttribute('aria-pressed', 'true');
  await expect(myRow(page, 'Ranking de hoy')).toContainText(name);
  await expect(myRow(page, 'Ranking de hoy')).toContainText('11 pts');
  await expect(page.getByText('Ponte un nombre para ver el ranking.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Histórico' }).click();
  await expect(myRow(page, 'Ranking histórico')).toContainText(name);
  await expect(myRow(page, 'Ranking histórico')).toContainText('11 pts');

  // Otro jugador, en otro navegador, no puede ponerse el mismo nombre.
  const other = await browser.newContext({ reducedMotion: 'reduce' });
  try {
    const second = await other.newPage();
    await second.goto('/');
    // "Jugar" crea la identidad; sin ella "Tu cuenta" no ofrece elegir nombre.
    await second.getByRole('link', { name: 'Jugar' }).click();
    await expect(answerBox(second)).toBeVisible();
    await second.goto('/cuenta');
    await nameField(second).fill(name.toUpperCase());
    await second.getByRole('button', { name: 'Guardar nombre' }).click();
    await expect(second.getByText('Ese nombre ya está cogido. Elige otro.')).toBeVisible();
  } finally {
    await other.close();
  }
});
