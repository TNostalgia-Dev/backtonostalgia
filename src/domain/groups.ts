// Mensajes y validación de los grupos (spec player-groups). Los nombres dentro
// de un grupo siguen las reglas del nombre del ranking (username.ts); el
// nombre del grupo admite hasta 30 caracteres y no tiene reservados.
import { checkName, nameMessage, type NameCheck } from './username';

export const GROUP_NAME_MAX = 30;
export const MAX_GROUPS = 5;
export const MAX_MEMBERS = 50;

/** Comprueba el nombre de un grupo como lo hará el servidor. */
export function checkGroupName(input: string): NameCheck {
  return checkName(input, GROUP_NAME_MAX);
}

export type GroupStatus =
  | 'invalid_group_name'
  | 'invalid_group_chars'
  | 'invalid_length'
  | 'invalid_chars'
  | 'reserved'
  | 'taken'
  | 'too_many'
  | 'not_found'
  | 'banned'
  | 'full'
  | 'group_limit'
  | 'forbidden';

const MESSAGES: Record<
  Exclude<GroupStatus, 'invalid_length' | 'invalid_chars' | 'reserved'>,
  string
> = {
  invalid_group_name: `El nombre del grupo debe tener entre 3 y ${String(GROUP_NAME_MAX)} caracteres.`,
  invalid_group_chars: 'Usa solo letras, números, espacios, guion, punto o guion bajo.',
  taken: 'Ese nombre ya está cogido en este grupo. Elige otro.',
  too_many: 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.',
  not_found: 'No hay ningún grupo con ese código.',
  banned: 'No puedes entrar en este grupo.',
  full: 'Este grupo está completo.',
  group_limit: `Ya estás en ${String(MAX_GROUPS)} grupos. Sal de uno para entrar en otro.`,
  forbidden: 'Solo quien administra el grupo puede hacerlo.',
};

/** Mensaje para el jugador según el status de una función de grupos. */
export function groupMessage(status: GroupStatus): string {
  if (status === 'invalid_length' || status === 'invalid_chars' || status === 'reserved') {
    return nameMessage(status);
  }
  return MESSAGES[status];
}

/**
 * Mensaje para un nombre de grupo no válido escrito en el cliente: el
 * servidor solo responde invalid_group_name, pero aquí se sabe si sobra
 * longitud o sobran signos.
 */
export function groupNameMessage(check: Exclude<NameCheck, { status: 'ok' }>): string {
  return groupMessage(
    check.status === 'invalid_chars' ? 'invalid_group_chars' : 'invalid_group_name',
  );
}
