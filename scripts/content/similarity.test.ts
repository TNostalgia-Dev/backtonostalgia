import { describe, expect, it } from 'vitest';
import {
  editDistance,
  endsInCes,
  isSingularPluralPair,
  nearDistance,
  nearPairs,
  singularPluralPairs,
} from './similarity.ts';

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

describe('nearPairs', () => {
  // Regla de la spec (Umbral de parecido de la sugerencia), escrita aparte
  // para comparar: distancia 1 hasta 7 caracteres y 2 desde 8, con la longitud
  // de la más corta, y la misma primera letra si la más corta tiene menos de 7.
  const near = (a: string, b: string): boolean => {
    const shortest = Math.min([...a].length, [...b].length);
    const distance = editDistance(a, b);
    if (distance === 0 || distance > (shortest <= 7 ? 1 : 2)) return false;
    return shortest >= 7 || [...a][0] === [...b][0];
  };
  const keys = [
    'gato',
    'pato',
    'plato',
    'vaca',
    'oca',
    'carnero',
    'cordero',
    'mesa',
    'misa',
    'elefante',
    'elefantes',
    'lavadora',
    'lavadero',
    'escalera',
    'rscalera',
    'cartera',
    'xartera',
    'tienda',
    'agenda',
  ];
  const index = (key: string): number => keys.indexOf(key);
  const pair = (a: string, b: string): [number, number] => [index(a), index(b)];

  it('encuentra los mismos pares que comparar todos con todos', () => {
    const brute: [number, number][] = [];
    keys.forEach((a, i) => {
      keys.forEach((b, j) => {
        if (i < j && near(a, b)) brute.push([i, j]);
      });
    });
    expect(nearPairs(keys)).toEqual(brute);
  });

  it('aplica la primera letra y la distancia según la longitud', () => {
    const pairs = nearPairs(keys);
    expect(pairs).toContainEqual(pair('pato', 'plato'));
    expect(pairs).toContainEqual(pair('mesa', 'misa'));
    expect(pairs).toContainEqual(pair('lavadora', 'lavadero'));
    expect(pairs).toContainEqual(pair('escalera', 'rscalera'));
    expect(pairs).toContainEqual(pair('cartera', 'xartera'));
    expect(pairs).not.toContainEqual(pair('gato', 'pato'));
    expect(pairs).not.toContainEqual(pair('carnero', 'cordero'));
    expect(pairs).not.toContainEqual(pair('vaca', 'oca'));
    expect(pairs).not.toContainEqual(pair('tienda', 'agenda'));
  });

  it('nearDistance corta en 7 caracteres', () => {
    expect(nearDistance('cartera', 'carteras')).toBe(1);
    expect(nearDistance('lavadora', 'lavadero')).toBe(2);
  });
});

describe('singularPluralPairs', () => {
  it('encuentra las parejas de singular y plural', () => {
    const keys = [
      'moneda',
      'monedas',
      'mes',
      'meses',
      'luz',
      'luces',
      'gafa de sol',
      'gafas de sol',
      'gato',
      'pato',
    ];
    expect(singularPluralPairs(keys)).toEqual([
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
    ]);
  });
});
