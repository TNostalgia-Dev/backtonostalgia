// Credenciales de Supabase para las cargas de contenido (content:push y
// content:facts:push). La clave secreta no se guarda en ningún fichero: se pide
// al Supabase CLI (supabase status en local; supabase projects api-keys en dev
// y prod, que requiere haber hecho supabase login). También se pueden pasar
// SUPABASE_URL y SUPABASE_SECRET_KEY como variables de entorno.
import { execSync } from 'node:child_process';

export const PROJECTS = {
  dev: 'smoujflatfseziqygvex',
  prod: 'rpgbezszwcavivasyhui',
} as const;

export type Env = 'local' | keyof typeof PROJECTS;

export function isEnv(value: unknown): value is Env {
  return value === 'local' || value === 'dev' || value === 'prod';
}

function cliJson(command: string): unknown {
  const output = execSync(`supabase ${command} --output json`, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const start = Math.min(
    ...['{', '['].map((char) => output.indexOf(char)).filter((index) => index >= 0),
  );
  return JSON.parse(output.slice(start));
}

export function credentials(env: Env): { url: string; key: string } {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (url !== undefined && key !== undefined) {
    return { url, key };
  }
  if (env === 'local') {
    const status = cliJson('status') as { API_URL: string; SECRET_KEY: string };
    return { url: status.API_URL, key: status.SECRET_KEY };
  }
  const ref = PROJECTS[env];
  const keys = cliJson(`projects api-keys --project-ref ${ref} --reveal`) as {
    type: string;
    api_key: string;
  }[];
  const secret = keys.find((k) => k.type === 'secret');
  if (secret === undefined) {
    throw new Error(`El proyecto ${ref} no tiene clave secreta`);
  }
  return { url: `https://${ref}.supabase.co`, key: secret.api_key };
}
