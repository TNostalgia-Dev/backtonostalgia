// Código de un grupo (spec player-groups; cambio grupos, design.md, decisión
// 3): 6 letras sin I, L ni O, que se muestran como ABC-DEF. La migración
// *_grupos.sql usa el mismo alfabeto en el check de public.groups.code y
// groupCode.test.ts comprueba que coinciden.

/** 23 letras: sin I, L ni O, que se confunden. */
export const GROUP_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ';
export const GROUP_CODE_LENGTH = 6;

/** Más de esto no puede ser un código: el servidor lo descarta sin contarlo. */
export const GROUP_CODE_MAX_INPUT = 20;

/**
 * Forma canónica del código (6 letras en mayúsculas, sin separadores), o null
 * si no es un código válido. Ignora mayúsculas, espacios y guiones.
 */
export function normalizeGroupCode(input: string): string | null {
  const canonical = input.toUpperCase().replace(/[\s-]/g, '');
  if (canonical.length !== GROUP_CODE_LENGTH) return null;
  return [...canonical].every((char) => GROUP_CODE_ALPHABET.includes(char)) ? canonical : null;
}

/** "ABC-DEF" a partir de la forma canónica. */
export function formatGroupCode(canonical: string): string {
  return canonical.length > 3 ? `${canonical.slice(0, 3)}-${canonical.slice(3)}` : canonical;
}

/**
 * Lo que se ve en el campo mientras se escribe: mayúsculas, solo letras y
 * números, como mucho 6, y el guion a partir de la cuarta. Las letras que no
 * están en el alfabeto se dejan, para que el aviso de "no existe" llegue del
 * servidor y no parezca que el teclado no responde.
 */
export function typeGroupCode(input: string): string {
  const letters = input
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
    .slice(0, GROUP_CODE_LENGTH);
  return formatGroupCode(letters);
}

/** Ruta de la invitación: /grupos/unirse/<6 letras>. */
export const groupInvitePath = (canonical: string) => `/grupos/unirse/${canonical}`;
