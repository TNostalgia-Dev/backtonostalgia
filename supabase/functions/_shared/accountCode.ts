// Generación del código de cuenta en la Edge Function account-code (cambio
// cuenta-con-codigo, design.md, decisiones 2 y 3). Copia de las constantes de
// src/domain/accountCode.ts, que Deno no puede importar;
// src/domain/accountCode.test.ts comprueba que coinciden. Sin dependencias de
// Deno, para que Vitest pueda importarlo.

/** Crockford Base32: sin I, L, O ni U, que se confunden. */
export const ACCOUNT_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const ACCOUNT_CODE_LENGTH = 16;
export const ACCOUNT_CODE_ID_LENGTH = 6;
export const ACCOUNT_CODE_EMAIL_DOMAIN = 'cuentas.backtonostalgia.invalid';

/**
 * Código canónico (16 caracteres, 80 bits) con el generador criptográfico.
 * 256 es múltiplo de 32, así que tomar 5 bits de cada byte no sesga el
 * alfabeto y no hace falta descartar ninguno.
 */
export function generateAccountCode(): string {
  const bytes = new Uint8Array(ACCOUNT_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => ACCOUNT_CODE_ALPHABET.charAt(byte & 31)).join('');
}

/** "XXXX-XXXX-XXXX-XXXX" a partir de la forma canónica. */
export function formatAccountCode(canonical: string): string {
  return canonical.match(/.{1,4}/g)?.join('-') ?? canonical;
}

/** Email sintético y contraseña de Supabase Auth para un código canónico. */
export function accountCodeCredentials(canonical: string): { email: string; password: string } {
  const id = canonical.slice(0, ACCOUNT_CODE_ID_LENGTH).toLowerCase();
  return {
    email: `${id}@${ACCOUNT_CODE_EMAIL_DOMAIN}`,
    password: canonical.slice(ACCOUNT_CODE_ID_LENGTH),
  };
}
