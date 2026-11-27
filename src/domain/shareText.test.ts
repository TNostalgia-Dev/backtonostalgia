import { describe, expect, it } from 'vitest';
import { EMPTY_ROW, shareText, type ShareInput } from './shareText';

const base: ShareInput = {
  number: 12,
  challengeYear: 2026,
  totalPoints: 45,
  questions: [['siempre', 'reliquia', 'vintage'], ['ayer'], ['retro', 'siempre']],
  url: 'https://backtonostalgia.es',
};

describe('shareText', () => {
  it('lleva el número del reto, el año de destino y los años retrocedidos', () => {
    expect(shareText(base).split('\n')[0]).toBe('Back to Nostalgia #12 ⏪ 1981 (−45 años)');
  });

  it('una fila de emojis por pregunta, de la respuesta más rara a la más común', () => {
    expect(shareText(base).split('\n').slice(1, 4)).toEqual(['🟨🟪⬜', '🟩', '🟦⬜']);
  });

  it('termina con el enlace del juego', () => {
    expect(shareText(base).split('\n').at(-1)).toBe('https://backtonostalgia.es');
  });

  it('una pregunta sin aciertos muestra la fila vacía', () => {
    const text = shareText({ ...base, questions: [['siempre'], [], ['ayer']] });
    expect(text.split('\n')[2]).toBe(EMPTY_ROW);
  });

  it('no revela el texto de ninguna respuesta', () => {
    const text = shareText(base);
    expect(text).not.toMatch(/Reliquia|Vintage|Retro|siempre|ayer/i);
    expect(text.split('\n')).toHaveLength(5);
  });

  it('con 0 puntos se queda en el presente', () => {
    expect(shareText({ ...base, totalPoints: 0, questions: [[], [], []] }).split('\n')[0]).toBe(
      'Back to Nostalgia #12 ⏪ 2026 sin moverme del presente',
    );
  });

  it('con 1 punto usa el singular', () => {
    expect(shareText({ ...base, totalPoints: 1 }).split('\n')[0]).toBe(
      'Back to Nostalgia #12 ⏪ 2025 (−1 año)',
    );
  });

  it('al pasar del límite muestra 1850 y los años reales', () => {
    expect(shareText({ ...base, totalPoints: 200 }).split('\n')[0]).toBe(
      'Back to Nostalgia #12 ⏪ 1850 (−200 años)',
    );
  });

  it('sin número de reto, solo el nombre', () => {
    expect(shareText({ ...base, number: null }).split('\n')[0]).toBe(
      'Back to Nostalgia ⏪ 1981 (−45 años)',
    );
  });
});
