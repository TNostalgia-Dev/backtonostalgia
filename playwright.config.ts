// Tests de extremo a extremo con Playwright contra Supabase local
// (pnpm db:start). Arranca Vite si no está ya en marcha.
import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from 'vite';

const PORT = 5173;
const BASE_URL = `http://localhost:${String(PORT)}`;

// Las mismas variables que usa la app (.env.local), para saber qué Supabase es "nuestro".
const env = loadEnv('development', process.cwd(), 'VITE_');
process.env.E2E_SUPABASE_URL ??= env.VITE_SUPABASE_URL;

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
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
