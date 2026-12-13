// Lógica de pnpm admin:block-name (cambio ranking-solo-con-nombre, design.md,
// decisión 6), sin red ni proceso para poder probarla con Vitest. El comando
// está en block-name.ts.
import { parseArgs } from 'node:util';
import { isEnv, type Env } from '../content/credentials.ts';

export const USAGE = 'Uso: pnpm admin:block-name --env local|dev|prod [--confirm-prod] "<nombre>"';

export type BlockNameArgs = { ok: true; env: Env; name: string } | { ok: false; error: string };

/** Lee los argumentos. En prod exige --confirm-prod antes de pedir credenciales. */
export function parseBlockNameArgs(args: string[]): BlockNameArgs {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        env: { type: 'string' },
        'confirm-prod': { type: 'boolean', default: false },
      },
    });
  } catch (error) {
    return { ok: false, error: `${(error as Error).message}\n${USAGE}` };
  }
  const { values, positionals } = parsed;
  if (!isEnv(values.env)) {
    return { ok: false, error: USAGE };
  }
  if (positionals.length !== 1 || positionals[0].trim() === '') {
    return {
      ok: false,
      error: `Indica un solo nombre, entre comillas si lleva espacios.\n${USAGE}`,
    };
  }
  if (values.env === 'prod' && !values['confirm-prod']) {
    return { ok: false, error: 'Para retirar un nombre en producción añade --confirm-prod' };
  }
  return { ok: true, env: values.env, name: positionals[0] };
}

/** Respuesta de public.admin_block_username. */
export type BlockNameResult =
  { status: 'ok'; name: string; cleared: number } | { status: 'invalid' };

/** Mensaje final: { ok: false } si el nombre no es válido. */
export function blockNameMessage(
  env: Env,
  result: BlockNameResult,
): { ok: boolean; message: string } {
  if (result.status === 'invalid') {
    return {
      ok: false,
      message:
        'Ese texto no es un nombre válido (de 3 a 20 letras, números, espacios, "_", "." o "-"). No se ha bloqueado nada.',
    };
  }
  const players =
    result.cleared === 0
      ? 'ningún jugador lo tenía'
      : result.cleared === 1
        ? 'se lo ha quitado a 1 jugador'
        : `se lo ha quitado a ${String(result.cleared)} jugadores`;
  return { ok: true, message: `${env}: "${result.name}" bloqueado; ${players}.` };
}
