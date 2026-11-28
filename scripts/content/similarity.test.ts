import { describe, expect, it } from 'vitest';
import { editDistance, endsInCes, isSingularPluralPair } from './similarity.ts';

describe('isSingularPluralPair', () => {
  it.each([
    ['moneda', 'monedas'],
    ['monedas', 'moneda'],
    ['camion', 'camiones'],
    ['gafa de sol', 'gafas de sol'],
    ['lapiz', 'lapices'],
    ['pez', 'peces'],
  ])('%j y %j son pareja', (a, b) => {
    expect(isSingularPluralPair(a, b)).toBe(true);
  });

  it.each([
    ['gato', 'pato'],
    ['moneda', 'moneda'],
    ['gafas', 'gafas de sol'],
    ['sol', 'col'],
    ['luz', 'luces de colores'],
    ['casa roja', 'casas verdes'],
  ])('%j y %j no son pareja', (a, b) => {
    expect(isSingularPluralPair(a, b)).toBe(false);
  });
});

describe('editDistance', () => {
  it.each([
    ['gato', 'gato', 0],
    ['gato', 'pato', 1],
    ['carteta', 'cartera', 1],
    ['gato', 'gatos', 1],
    ['', 'sol', 3],
    ['kitten', 'sitting', 3],
    ['año', 'ano', 1],
  ])('%j → %j = %i', (a, b, expected) => {
    expect(editDistance(a, b)).toBe(expected);
  });
});

describe('endsInCes', () => {
  it('detecta la última palabra en -ces', () => {
    expect(endsInCes('peces')).toBe(true);
    expect(endsInCes('luces de navidad')).toBe(false);
    expect(endsInCes('arbol de luces')).toBe(true);
    expect(endsInCes('ces')).toBe(false);
  });
});
