/**
 * Comprobación básica de email antes de pedir el enlace (el servidor valida
 * de verdad). Sin expresiones regulares con retroceso: una @, algo antes y un
 * dominio con un punto que no esté en un extremo.
 */
export function looksLikeEmail(value: string): boolean {
  if (/\s/.test(value)) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local = '', domain = ''] = parts;
  const dot = domain.lastIndexOf('.');
  return local !== '' && dot > 0 && dot < domain.length - 1;
}
