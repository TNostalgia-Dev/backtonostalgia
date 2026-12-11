// Reglas del nombre en el ranking (spec player-account; cambio ranking-global,
// design.md, decisión 2). Copia de private.check_display_name
// (supabase/migrations/*_ranking_global.sql), salvo los nombres reservados,
// que solo comprueba el servidor.
//
// El servidor es quien decide: el cliente solo adelanta el formato para dar el
// mensaje sin esperar a la red. Las dos versiones se prueban con los mismos
// casos (username.test.ts y supabase/tests/username_test.sql).

export const USERNAME_MAX = 20;
const NAME_MIN = 3;
/** Por encima de esto el servidor descarta el texto sin procesarlo. */
const RAW_MAX = 100;

/**
 * Letras de cualquier alfabeto, números, espacio, "_", "." y "-", como las
 * clases POSIX [[:alnum:]] de Postgres en UTF-8. Sin emojis ni otros signos.
 */
const ALLOWED = /^[\p{L}\p{Nd} _.-]+$/u;
const LETTER_OR_DIGIT = /[\p{L}\p{Nd}]/u;

export type NameStatus =
  'ok' | 'invalid_length' | 'invalid_chars' | 'reserved' | 'taken' | 'too_many';

export type NameCheck =
  { status: 'ok'; name: string } | { status: 'invalid_length' | 'invalid_chars' };

/**
 * Deja el nombre como lo guardaría el servidor: forma Unicode compuesta (NFC),
 * sin espacios en los extremos y con los espacios seguidos reducidos a uno.
 */
export function cleanName(input: string): string {
  return input.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** Comprueba la longitud y los caracteres de un nombre visible. */
export function checkName(input: string, max: number = USERNAME_MAX): NameCheck {
  // Caracteres y no unidades de UTF-16, como char_length en Postgres.
  if ([...input].length > RAW_MAX) return { status: 'invalid_length' };
  const name = cleanName(input);
  const length = [...name].length;
  if (length < NAME_MIN || length > max) return { status: 'invalid_length' };
  if (!ALLOWED.test(name) || !LETTER_OR_DIGIT.test(name)) return { status: 'invalid_chars' };
  return { status: 'ok', name };
}

const MESSAGES: Record<Exclude<NameStatus, 'ok'>, string> = {
  invalid_length: `El nombre debe tener entre ${String(NAME_MIN)} y ${String(USERNAME_MAX)} caracteres.`,
  invalid_chars: 'Usa solo letras, números, espacios, guion, punto o guion bajo.',
  reserved: 'Ese nombre no está disponible. Elige otro.',
  taken: 'Ese nombre ya está cogido. Elige otro.',
  too_many: 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.',
};

/** Mensaje para el jugador según el resultado de validar o guardar el nombre. */
export function nameMessage(status: Exclude<NameStatus, 'ok'>): string {
  return MESSAGES[status];
}
