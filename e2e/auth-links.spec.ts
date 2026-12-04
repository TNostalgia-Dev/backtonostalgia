// Enlaces de email ligados al navegador que los pidió (spec player-account;
// cambio endurecer-seguridad, design.md, decisiones 6 y 9). Supabase local deja
// los emails en Mailpit, que se lee por su API.
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test';

// Cada test abre varios navegadores y espera emails: más tiempo del normal.
test.describe.configure({ timeout: 90_000 });

interface MailpitSummary {
  ID: string;
  Subject: string;
  To: { Address: string }[];
}

function mailpitUrl(): string {
  const url = process.env.E2E_MAILPIT_URL;
  if (url === undefined || url === '') {
    throw new Error('Falta Mailpit: arranca Supabase local sin excluirlo (pnpm db:start)');
  }
  return url;
}

/** Un email distinto por test y proyecto: los tests corren en paralelo. */
function uniqueEmail(testInfo: TestInfo, tag: string): string {
  const suffix = `${testInfo.project.name}-${String(Date.now())}-${String(testInfo.workerIndex)}`;
  return `${tag}-${suffix}@example.com`;
}

/** Espera el email con ese asunto para esa dirección y devuelve su enlace. */
async function linkFromEmail(to: string, subject: string): Promise<string> {
  const base = mailpitUrl();
  let id: string | undefined;
  await expect
    .poll(
      async () => {
        const response = await fetch(
          `${base}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`,
        );
        const { messages } = (await response.json()) as { messages: MailpitSummary[] };
        id = messages.find((message) => message.Subject === subject)?.ID;
        return id;
      },
      { message: `email "${subject}" para ${to}`, timeout: 15_000 },
    )
    .toBeDefined();

  const response = await fetch(`${base}/api/v1/message/${id ?? ''}`);
  const { HTML } = (await response.json()) as { HTML: string };
  const href = /href="([^"]+\/auth\/v1\/verify[^"]+)"/.exec(HTML)?.[1];
  if (href === undefined) throw new Error(`Sin enlace en el email "${subject}"`);
  return href.replaceAll('&amp;', '&');
}

async function linkEmail(page: Page, email: string): Promise<void> {
  await page.goto('/cuenta');
  await page.getByLabel('Tu email').fill(email);
  await page.getByRole('button', { name: 'Vincular email' }).click();
  await expect(page.getByRole('status')).toContainText('Ábrelo en este mismo navegador');
  await page.goto(await linkFromEmail(email, 'Confirma tu email en Back to Nostalgia'));
  await expect(page.getByText('Tu cuenta está vinculada a')).toContainText(email);
}

async function requestSignInLink(browser: Browser, email: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('/cuenta');
  await page.getByLabel('Email de tu cuenta').fill(email);
  await page.getByRole('button', { name: 'Entrar con tu email' }).click();
  await expect(page.getByRole('status')).toContainText('Ábrelo en este mismo navegador');
  return { context, page };
}

test('vincular el email en el mismo navegador', async ({ page }, testInfo) => {
  await linkEmail(page, uniqueEmail(testInfo, 'vincular'));
});

test('"Entrar con tu email" funciona en el navegador que pidió el enlace', async ({
  page,
  browser,
}, testInfo) => {
  const email = uniqueEmail(testInfo, 'entrar');
  await linkEmail(page, email);

  const other = await requestSignInLink(browser, email);
  await other.page.goto(await linkFromEmail(email, 'Tu enlace para entrar en Back to Nostalgia'));
  await expect(other.page.getByText('Tu cuenta está vinculada a')).toContainText(email);
  await other.context.close();
});

test('el enlace abierto en otro navegador no da acceso a la cuenta', async ({
  page,
  browser,
}, testInfo) => {
  const email = uniqueEmail(testInfo, 'ajeno');
  await linkEmail(page, email);

  const requester = await requestSignInLink(browser, email);
  const link = await linkFromEmail(email, 'Tu enlace para entrar en Back to Nostalgia');

  const stranger = await browser.newContext();
  const strangerPage = await stranger.newPage();
  await strangerPage.goto(link);
  await strangerPage.goto('/cuenta');
  await expect(strangerPage.getByText('Aún no has jugado en este navegador.')).toBeVisible();
  await expect(strangerPage.getByText(email)).toHaveCount(0);

  await stranger.close();
  await requester.context.close();
});
