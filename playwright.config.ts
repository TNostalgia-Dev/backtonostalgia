// Tests de extremo a extremo con Playwright contra Supabase local
// (pnpm db:start), nunca contra dev ni prod. Arranca su propio Vite en otro
// puerto con la URL y la clave de Supabase local, así que da igual a qué
// Supabase apunte .env.local.
import { defineConfig, devices } from '@playwright/test';
import { localSupabase } from './e2e/local-supabase.ts';

const PORT = 5174;
const BASE_URL = `http://localhost:${String(PORT)}`;

// La configuración se evalúa también en cada worker: solo se pregunta al CLI
// una vez y los workers heredan las variables.
if (process.env.E2E_SUPABASE_ANON_KEY === undefined) {
  const supabase = localSupabase();
  process.env.E2E_SUPABASE_URL = supabase.url;
  process.env.E2E_SUPABASE_ANON_KEY = supabase.publishableKey;
  // Solo para e2e/account-code.spec.ts: simular que pasa el límite de códigos.
  process.env.E2E_SUPABASE_SECRET_KEY = supabase.secretKey;
}

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `node ./node_modules/vite/bin/vite.js --port ${String(PORT)} --strictPort`,
    url: BASE_URL,
    // Vite da prioridad a estas variables sobre los ficheros .env*.
    env: {
      VITE_SUPABASE_URL: process.env.E2E_SUPABASE_URL ?? '',
      VITE_SUPABASE_ANON_KEY: process.env.E2E_SUPABASE_ANON_KEY ?? '',
    },
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
