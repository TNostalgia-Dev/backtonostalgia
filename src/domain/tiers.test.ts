import { describe, expect, it } from 'vitest';
import { TIERS, tierPoints } from './tiers';

describe('tiers', () => {
  it('asigna 1, 2, 3, 5 y 10 puntos en orden de rareza', () => {
    expect(TIERS.map(tierPoints)).toEqual([1, 2, 3, 5, 10]);
  });
});
