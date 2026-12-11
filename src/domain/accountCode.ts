// Código de cuenta (spec player-account; cambio cuenta-con-codigo, design.md,
// decisiones 1 y 2). Son 16 caracteres del alfabeto Crockford Base32: los 6
// primeros identifican la cuenta y forman un email sintético que nunca recibe
// nada (.invalid, RFC 2606); los 10 últimos son la contraseña. La Edge
// Function account-code tiene su propia copia de estas constantes
// (supabase/functions/_shared/accountCode.ts) y accountCode.test.ts comprueba
// que coinciden.

/** Crockford Base32: sin I, L, O ni U, que se confunden. */
export const ACCOUNT_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const ACCOUNT_CODE_LENGTH = 16;
export const ACCOUNT_CODE_ID_LENGTH = 6;
export const ACCOUNT_CODE_EMAIL_DOMAIN = 'cuentas.backtonostalgia.invalid';

const GROUP_LENGTH = 4;

/** Lo que se suele confundir al copiar un código a mano. */
const LOOKALIKES = new Map([
  ['O', '0'],
  ['I', '1'],
  ['L', '1'],
]);

/**
 * Devuelve el código en su forma canónica (16 caracteres en mayúsculas, sin
 * separadores), o null si no es un código válido. Acepta minúsculas, espacios,
 * guiones y las letras O, I y L en lugar de 0 y 1.
 */
export function normalizeAccountCode(input: string): string | null {
  const canonical = [...input.toUpperCase().replace(/[\s-]/g, '')]
    .map((char) => LOOKALIKES.get(char) ?? char)
    .join('');
  if (canonical.length !== ACCOUNT_CODE_LENGTH) return null;
  return [...canonical].every((char) => ACCOUNT_CODE_ALPHABET.includes(char)) ? canonical : null;
}

/** "XXXX-XXXX-XXXX-XXXX" a partir de la forma canónica. */
export function formatAccountCode(canonical: string): string {
  const groups: string[] = [];
  for (let start = 0; start < canonical.length; start += GROUP_LENGTH) {
    groups.push(canonical.slice(start, start + GROUP_LENGTH));
  }
  return groups.join('-');
}

export interface AccountCodeCredentials {
  email: string;
  password: string;
}

/** Email sintético y contraseña de Supabase Auth para un código canónico. */
export function accountCodeCredentials(canonical: string): AccountCodeCredentials {
  const id = canonical.slice(0, ACCOUNT_CODE_ID_LENGTH).toLowerCase();
  return {
    email: `${id}@${ACCOUNT_CODE_EMAIL_DOMAIN}`,
    password: canonical.slice(ACCOUNT_CODE_ID_LENGTH),
  };
}
