import { describe, expect, it } from 'vitest';
import migration from '../../supabase/migrations/20261212130000_grupos.sql?raw';
import {
  GROUP_CODE_ALPHABET,
  formatGroupCode,
  groupInvitePath,
  normalizeGroupCode,
  typeGroupCode,
} from './groupCode';

describe('normalizeGroupCode', () => {
  it.each([
    ['ABCDEF', 'ABCDEF'],
    ['abcdef', 'ABCDEF'],
    ['abc def', 'ABCDEF'],
    ['ABC-DEF', 'ABCDEF'],
    ['  a-b c-d e f ', 'ABCDEF'],
  ])('«%s» es %s', (input, expected) => {
    expect(normalizeGroupCode(input)).toBe(expected);
  });

  it.each([
    ['ABCDE', 'cinco letras'],
    ['ABCDEFG', 'siete letras'],
    ['', 'vacío'],
    ['ABCDEI', 'con I'],
    ['ABCDEL', 'con L'],
    ['ABCDEO', 'con O'],
    ['ABC1EF', 'con un número'],
    ['ABCÑEF', 'con Ñ'],
    ['ABC_EF', 'con guion bajo'],
  ])('«%s» (%s) no es un código', (input) => {
    expect(normalizeGroupCode(input)).toBeNull();
  });
});

describe('formatGroupCode', () => {
  it('separa las dos mitades con un guion', () => {
    expect(formatGroupCode('ABCDEF')).toBe('ABC-DEF');
  });
});

describe('typeGroupCode', () => {
  it.each([
    ['a', 'A'],
    ['abc', 'ABC'],
    ['abcd', 'ABC-D'],
    ['abc def', 'ABC-DEF'],
    ['ABC-DEF', 'ABC-DEF'],
    ['abc-defgh', 'ABC-DEF'],
    ['ab--c', 'ABC'],
  ])('al escribir «%s» se ve %s', (input, expected) => {
    expect(typeGroupCode(input)).toBe(expected);
  });
});

describe('groupInvitePath', () => {
  it('lleva las 6 letras sin guion', () => {
    expect(groupInvitePath('ABCDEF')).toBe('/grupos/unirse/ABCDEF');
  });
});

describe('alfabeto', () => {
  it('tiene 23 letras, sin I, L ni O', () => {
    expect(GROUP_CODE_ALPHABET).toHaveLength(23);
    expect(GROUP_CODE_ALPHABET).not.toMatch(/[ILO]/);
  });

  it('coincide con el check de la migración y con el del servidor', () => {
    const checks = [...migration.matchAll(/'\^\[([A-Z-]+)\]\{6\}\$'/g)].map((m) => m[1]);
    // El check de public.groups.code y private.normalize_group_code.
    expect(checks).toHaveLength(2);
    for (const range of checks) {
      const letters = new RegExp(`^[${range ?? ''}]$`);
      const accepted = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((c) => letters.test(c)).join('');
      expect(accepted).toBe(GROUP_CODE_ALPHABET);
    }
    expect(migration).toContain(`v_alphabet constant text := '${GROUP_CODE_ALPHABET}'`);
  });
});
