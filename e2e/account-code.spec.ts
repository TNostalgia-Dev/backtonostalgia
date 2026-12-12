// Código de cuenta (specs player-account y platform-security; cambio
// cuenta-con-codigo, design.md, decisión 9): crear el código, entrar con él en
// otro navegador, generar uno nuevo que invalida el anterior y saca a los demás
// dispositivos, y altas solo anónimas. Contra Supabase local, con la Edge
// Function account-code y el hook before-user-created.
import { createClient } from '@supabase/supabase-js';
import { expect, test, type Browser, type Page } from '@playwright/test';

// Sin animaciones: aquí no se comprueba ninguna, y el cielo y los neones,
// pintados por software en varios navegadores a la vez, se comen la CPU que
// necesita el Supabase local y frenan también a los tests que corren al lado
// (ver e2e/privacy.spec.ts).
test.use({ reducedMotion: 'reduce' });

const CODE_PATTERN = /^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){3}$/;

function env(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') throw new Error(`Falta ${name} (playwright.config.ts)`);
  return value;
}

/** Sesión de supabase-js guardada en localStorage (sb-<ref>-auth-token). */
async function storedSession(page: Page): Promise<{ userId: string; refreshToken: string }> {
  const raw = await page.evaluate(() => {
    const key = Object.keys(localStorage).find(
      (k) => k.startsWith('sb-') && k.endsWith('-auth-token'),
    );
    return key === undefined ? null : localStorage.getItem(key);
  });
  if (raw === null) throw new Error('Sin sesión guardada');
  const session = JSON.parse(raw) as { refresh_token: string; user: { id: string } };
  return { userId: session.user.id, refreshToken: session.refresh_token };
}

/** Crea la identidad anónima como un jugador: pulsando "Jugar". */
async function startPlaying(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('link', { name: 'Jugar' }).click();
  // Basta con la identidad: no hace falta esperar a que cargue la pregunta,
  // que con varios workers a la vez puede tardar más de 5 s.
  await expect(page).toHaveURL(/\/jugar$/);
  await expect
    .poll(
      () =>
        storedSession(page).then(
          () => true,
          () => false,
        ),
      { timeout: 20_000 },
    )
    .toBe(true);
}

/** Espera al código recién creado y lo devuelve. */
async function readNewCode(page: Page): Promise<string> {
  const code = page.getByText(CODE_PATTERN);
  // La Edge Function local arranca un worker por petición: con varios tests a
  // la vez, crear el código puede pasar de 5 s.
  await expect(code).toBeVisible({ timeout: 20_000 });
  return (await code.textContent()) ?? '';
}

async function signInWithCode(browser: Browser, code: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('/cuenta');
  await page.getByLabel('Código de cuenta').fill(code);
  await page.getByRole('button', { name: 'Entrar con el código' }).click();
  // Con varios tests a la vez, el Supabase local puede tardar más de 5 s en
  // responder: se espera a que acabe el intento, salga bien o mal.
  await expect(page.getByRole('button', { name: 'Entrando…' })).toHaveCount(0, {
    timeout: 20_000,
  });
  return { context, page };
}

/** Simula que ha pasado el minuto del límite de códigos (solo Supabase local). */
async function forgetRateLimit(userId: string): Promise<void> {
  const admin = createClient(env('E2E_SUPABASE_URL'), env('E2E_SUPABASE_SECRET_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await admin.auth.admin.updateUserById(userId, {
    app_metadata: { account_code_issued_at: '2000-01-01T00:00:00.000Z' },
  });
  if (error !== null) throw error;
}

test.describe.configure({ timeout: 90_000 });

test('crear el código y entrar con él en otro navegador', async ({ page, browser }) => {
  await startPlaying(page);
  const owner = await storedSession(page);

  await page.goto('/cuenta');
  await expect(page.getByText(/Juegas sin código de cuenta/)).toBeVisible();
  await page.getByRole('button', { name: 'Crear código de cuenta' }).click();
  const code = await readNewCode(page);
  await expect(page.getByText(/Tu cuenta tiene código/)).toBeVisible();
  // Sigue en la misma cuenta, con una sesión nueva.
  expect((await storedSession(page)).userId).toBe(owner.userId);

  // Al volver, el código ya no se enseña.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Generar código nuevo' })).toBeVisible();
  await expect(page.getByText(CODE_PATTERN)).toHaveCount(0);

  // Otro navegador, escrito en minúsculas y sin guiones.
  const other = await signInWithCode(browser, code.replaceAll('-', '').toLowerCase());
  await expect(other.page.getByText(/Tu cuenta tiene código/)).toBeVisible();
  expect((await storedSession(other.page)).userId).toBe(owner.userId);
  await other.context.close();
});

test('un código nuevo invalida el anterior y saca a los demás dispositivos', async ({
  page,
  browser,
}) => {
  await startPlaying(page);
  await page.goto('/cuenta');
  await page.getByRole('button', { name: 'Crear código de cuenta' }).click();
  const oldCode = await readNewCode(page);
  const { userId } = await storedSession(page);

  const second = await signInWithCode(browser, oldCode);
  await expect(second.page.getByText(/Tu cuenta tiene código/)).toBeVisible();
  const { refreshToken } = await storedSession(second.page);

  await forgetRateLimit(userId);
  await page.reload();
  await page.getByRole('button', { name: 'Generar código nuevo' }).click();
  await page.getByRole('button', { name: 'Sí, generar código nuevo' }).click();
  const newCode = await readNewCode(page);
  expect(newCode).not.toBe(oldCode);
  await expect(page.getByText(/Tu cuenta tiene código/)).toBeVisible();

  // El código anterior ya no sirve.
  const stranger = await signInWithCode(browser, oldCode);
  await expect(stranger.page.getByLabel('Código de cuenta')).toHaveAccessibleDescription(
    'Ese código no es válido.',
  );
  await expect(stranger.page.getByText('Aún no has jugado en este navegador.')).toBeVisible();

  // El otro dispositivo no puede renovar su sesión.
  const refresh = await fetch(`${env('E2E_SUPABASE_URL')}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: env('E2E_SUPABASE_ANON_KEY'), 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  expect(refresh.status).toBe(400);

  // El nuevo sí.
  const third = await signInWithCode(browser, newCode);
  await expect(third.page.getByText(/Tu cuenta tiene código/)).toBeVisible();

  await Promise.all([second.context.close(), stranger.context.close(), third.context.close()]);
});

test('borrar una cuenta con código no deja errores y el código deja de servir', async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      errors.push(`${String(response.status())} ${response.request().method()} ${response.url()}`);
    }
  });

  await startPlaying(page);
  await page.goto('/cuenta');
  await page.getByRole('button', { name: 'Crear código de cuenta' }).click();
  const code = await readNewCode(page);

  await page.getByRole('button', { name: 'Borrar mis datos' }).click();
  await page.getByRole('button', { name: 'Sí, borrar mis datos' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect
    .poll(() =>
      storedSession(page).then(
        () => 'con sesión',
        () => 'sin sesión',
      ),
    )
    .toBe('sin sesión');
  // Ni el 403 de /logout de un usuario ya borrado.
  expect(errors).toEqual([]);

  const other = await signInWithCode(browser, code);
  await expect(other.page.getByLabel('Código de cuenta')).toHaveAccessibleDescription(
    'Ese código no es válido.',
  );
  await other.context.close();
});

test('un código mal escrito no da acceso ni cambia la identidad', async ({ page }) => {
  await page.goto('/cuenta');
  await page.getByLabel('Código de cuenta').fill('ABCD-1234');
  await page.getByRole('button', { name: 'Entrar con el código' }).click();
  await expect(page.getByLabel('Código de cuenta')).toHaveAccessibleDescription(
    'Ese código no es válido.',
  );
  await expect(page.getByText('Aún no has jugado en este navegador.')).toBeVisible();
});

test('el servidor solo admite altas anónimas', async () => {
  const response = await fetch(`${env('E2E_SUPABASE_URL')}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: env('E2E_SUPABASE_ANON_KEY'), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `alta-${String(Date.now())}@example.com`,
      password: 'una-clave-cualquiera',
    }),
  });
  expect(response.ok).toBe(false);
  expect(response.status).toBeGreaterThanOrEqual(400);
});
