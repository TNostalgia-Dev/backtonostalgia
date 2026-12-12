import { describe, expect, it } from 'vitest';
import { checkGroupName, groupMessage, groupNameMessage } from './groups';

describe('checkGroupName', () => {
  it('admite de 3 a 30 caracteres con las reglas del nombre', () => {
    expect(checkGroupName('  Curro   2025 ')).toEqual({ status: 'ok', name: 'Curro 2025' });
    expect(checkGroupName('Los de la oficina de Valencia!')).toEqual({ status: 'invalid_chars' });
    expect(checkGroupName('C')).toEqual({ status: 'invalid_length' });
    expect(checkGroupName('x'.repeat(31))).toEqual({ status: 'invalid_length' });
    expect(checkGroupName('x'.repeat(30))).toEqual({ status: 'ok', name: 'x'.repeat(30) });
  });

  it('no tiene nombres reservados', () => {
    expect(checkGroupName('Admin')).toEqual({ status: 'ok', name: 'Admin' });
  });
});

describe('groupMessage', () => {
  it.each([
    ['invalid_group_name', 'El nombre del grupo debe tener entre 3 y 30 caracteres.'],
    ['invalid_length', 'El nombre debe tener entre 3 y 20 caracteres.'],
    ['reserved', 'Ese nombre no está disponible. Elige otro.'],
    ['taken', 'Ese nombre ya está cogido en este grupo. Elige otro.'],
    ['not_found', 'No hay ningún grupo con ese código.'],
    ['banned', 'No puedes entrar en este grupo.'],
    ['full', 'Este grupo está completo.'],
    ['group_limit', 'Ya estás en 5 grupos. Sal de uno para entrar en otro.'],
    ['too_many', 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.'],
  ] as const)('%s: «%s»', (status, message) => {
    expect(groupMessage(status)).toBe(message);
  });
});

describe('groupNameMessage', () => {
  it('distingue la longitud de los signos', () => {
    expect(groupNameMessage({ status: 'invalid_length' })).toBe(
      'El nombre del grupo debe tener entre 3 y 30 caracteres.',
    );
    expect(groupNameMessage({ status: 'invalid_chars' })).toBe(
      'Usa solo letras, números, espacios, guion, punto o guion bajo.',
    );
  });
});
