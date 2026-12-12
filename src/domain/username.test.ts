import { describe, expect, it } from 'vitest';
import { checkName, cleanName, nameMessage } from './username';

// Mismos casos que supabase/tests/username_test.sql (private.check_display_name).
describe('checkName', () => {
  it.each([
    ['Lucía', 'Lucía'],
    ['  Lucía   Pérez ', 'Lucía Pérez'],
    ['Peña', 'Peña'],
    ['Ñandú', 'Ñandú'],
    ['Müller', 'Müller'],
    ['José_9', 'José_9'],
    ['Ελένη', 'Ελένη'],
    ['Мария', 'Мария'],
    ['d.a-v_i d', 'd.a-v_i d'],
    ['a'.repeat(20), 'a'.repeat(20)],
  ])('acepta %j como %j', (input, name) => {
    expect(checkName(input)).toEqual({ status: 'ok', name });
  });

  it.each([
    ['Al', 'demasiado corto'],
    ['  Al  ', 'corto tras quitar los espacios'],
    ['a'.repeat(21), 'demasiado largo'],
    ['a'.repeat(101), 'más de 100 caracteres en bruto'],
  ])('rechaza %j por longitud (%s)', (input) => {
    expect(checkName(input)).toEqual({ status: 'invalid_length' });
  });

  it.each([
    ['Lucía<3', 'signo no permitido'],
    ['<script>', 'etiqueta'],
    ['...', 'sin letras ni números'],
    ['Lucía 😀', 'emoji'],
  ])('rechaza %j por caracteres (%s)', (input) => {
    expect(checkName(input)).toEqual({ status: 'invalid_chars' });
  });

  it('acepta hasta 30 caracteres si se le pide', () => {
    expect(checkName('a'.repeat(30), 30).status).toBe('ok');
    expect(checkName('a'.repeat(31), 30).status).toBe('invalid_length');
  });

  it('cuenta los caracteres y no las unidades de UTF-16', () => {
    expect(checkName('𝒜𝒜𝒜').status).not.toBe('invalid_length');
  });
});

describe('cleanName', () => {
  it('compone las tildes escritas como letra y acento separados', () => {
    expect(cleanName('Lucía'.normalize('NFD'))).toBe('Lucía');
  });
});

describe('nameMessage', () => {
  it.each([
    ['invalid_length', 'El nombre debe tener entre 3 y 20 caracteres.'],
    ['invalid_chars', 'Usa solo letras, números, espacios, guion, punto o guion bajo.'],
    ['reserved', 'Ese nombre no está disponible. Elige otro.'],
    ['taken', 'Ese nombre ya está cogido. Elige otro.'],
    ['too_many', 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.'],
  ] as const)('%s', (status, message) => {
    expect(nameMessage(status)).toBe(message);
  });
});
