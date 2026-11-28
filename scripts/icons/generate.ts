// pnpm icons:generate — genera los iconos PNG de la PWA a partir del logo en
// pixel art (src/components/logoPixels.ts), renderizándolo con Chromium.
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { LOGO_PIXELS } from '../../src/components/logoPixels.ts';

const OUT_DIR = path.resolve(import.meta.dirname, '../../public/icons');
const BACKGROUND = '#0d0b08';
const COLORS = { face: '#ffb000', hands: '#f5e6c8', arrow: '#3dff7a' } as const;

interface Icon {
  file: string;
  size: number;
  /** Parte del lienzo que ocupa el logo (los maskable necesitan margen de seguridad). */
  scale: number;
}

const ICONS: Icon[] = [
  { file: 'pwa-192x192.png', size: 192, scale: 0.86 },
  { file: 'pwa-512x512.png', size: 512, scale: 0.86 },
  { file: 'maskable-icon-512x512.png', size: 512, scale: 0.6 },
  { file: 'apple-touch-icon-180x180.png', size: 180, scale: 0.8 },
];

function svg(size: number, scale: number): string {
  const logo = Math.round(size * scale);
  const offset = (size - logo) / 2;
  const rects = LOGO_PIXELS.map(
    ({ x, y, color }) =>
      `<rect x="${String(x)}" y="${String(y)}" width="1" height="1" fill="${COLORS[color]}"/>`,
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(size)}" height="${String(size)}" shape-rendering="crispEdges">
    <rect width="${String(size)}" height="${String(size)}" fill="${BACKGROUND}"/>
    <svg x="${String(offset)}" y="${String(offset)}" width="${String(logo)}" height="${String(logo)}" viewBox="0 0 16 16">${rects}</svg>
  </svg>`;
}

await mkdir(OUT_DIR, { recursive: true });
const browser = await chromium.launch();
try {
  for (const icon of ICONS) {
    const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size } });
    await page.setContent(
      `<html><body style="margin:0">${svg(icon.size, icon.scale)}</body></html>`,
    );
    await page.screenshot({ path: path.join(OUT_DIR, icon.file), omitBackground: false });
    await page.close();
    console.log(`✓ public/icons/${icon.file}`);
  }
} finally {
  await browser.close();
}
