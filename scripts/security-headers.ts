// Cabeceras de seguridad de la app (spec platform-security; cambio
// endurecer-seguridad, design.md, decisión 4). vercel.json es la fuente: las
// sirve Vercel y vite.config.ts las reutiliza en `vite preview`.
import { readFileSync } from 'node:fs';
import path from 'node:path';

interface VercelConfig {
  headers?: { source: string; headers: { key: string; value: string }[] }[];
}

export const VERCEL_JSON = path.resolve(import.meta.dirname, '../vercel.json');

/** Cabeceras de la regla `/(.*)` de vercel.json, como objeto nombre → valor. */
export function appHeaders(file = VERCEL_JSON): Record<string, string> {
  const config = JSON.parse(readFileSync(file, 'utf8')) as VercelConfig;
  const rule = config.headers?.find((entry) => entry.source === '/(.*)');
  if (rule === undefined) {
    throw new Error(`${file} no tiene la regla de cabeceras "/(.*)"`);
  }
  return Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]));
}

/** Directivas de una Content-Security-Policy: nombre → fuentes. */
export function cspDirectives(policy: string): Map<string, string[]> {
  return new Map(
    policy
      .split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .filter((parts) => parts[0] !== '')
      .map(([name = '', ...sources]) => [name, sources]),
  );
}
