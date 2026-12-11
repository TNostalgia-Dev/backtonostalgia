import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { appHeaders } from './scripts/security-headers.ts';

const BACKGROUND = '#0b0418';

// https://vite.dev/config/
export default defineConfig({
  // Las mismas cabeceras que en Vercel (vercel.json), para probar la CSP con
  // `pnpm build && pnpm preview`. No se aplican a `vite dev`: el preámbulo de
  // React Refresh es un script en línea.
  preview: { headers: appHeaders() },
  plugins: [
    react(),
    tailwindcss(),
    // PWA (design.md, decisión 13): manifiesto, iconos y caché de la app. El
    // service worker solo precachea los ficheros de la propia app; no tiene
    // reglas de caché en tiempo de ejecución, así que las llamadas a Supabase
    // (otro dominio) siempre van a la red.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'favicon-96x96.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Back to Nostalgia',
        short_name: 'Nostalgia',
        description: 'El juego diario de respuestas raras que te lleva atrás en el tiempo.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: BACKGROUND,
        theme_color: BACKGROUND,
        icons: [
          { src: '/icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/icons/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        navigateFallback: '/index.html',
        runtimeCaching: [],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
