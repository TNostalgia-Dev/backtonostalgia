import { describe, expect, it } from 'vitest';
import { starStep, streakStep } from './effects';

describe('pasos de tono', () => {
  it('la racha sube un semitono por acierto previo, hasta una octava', () => {
    expect([0, 1, 2, 12, 13, 30].map(streakStep)).toEqual([0, 1, 2, 12, 12, 12]);
  });

  it('los destellos siguen la escala pentatónica, hasta dos octavas', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 10, 11, 40].map(starStep)).toEqual([
      0, 2, 4, 7, 9, 12, 14, 24, 24, 24,
    ]);
  });
});
