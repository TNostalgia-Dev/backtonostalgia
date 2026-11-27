import { describe, expect, it } from 'vitest';
import { normalize } from './normalize';

// Misma batería de casos que supabase/tests/schema_test.sql (bn_normalize).
describe('normalize', () => {
  it.each([
    ['Móvil', 'movil', 'quita la tilde'],
    ['  MOVIL ', 'movil', 'ignora mayúsculas y espacios en los extremos'],
    ['año', 'año', 'conserva la ñ'],
    ['AÑO', 'año', 'pasa Ñ a ñ'],
    ['Pingüino', 'pinguino', 'quita la diéresis'],
    ['crème brûlée', 'creme brulee', 'quita tildes graves y circunflejas'],
    ['ÁÉÍÓÚ', 'aeiou', 'quita tildes en mayúsculas'],
    ['pan   con\ttomate', 'pan con tomate', 'colapsa espacios y tabuladores'],
    ['Llaves', 'llaves', 'no quita plurales'],
  ])('%s → %s (%s)', (input, expected) => {
    expect(normalize(input)).toBe(expected);
  });
});
