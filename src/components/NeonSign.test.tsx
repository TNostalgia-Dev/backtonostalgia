import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioStateContext, type AudioState } from '../audio/audioContext';
import { DEFAULT_AUDIO_SETTINGS } from '../audio/settings';
import { NeonSign } from './NeonSign';
import { NOSTALGIA_START } from './neonFlicker';

// Con azar 0: una ráfaga cada 4 s, siempre sobre la primera pieza libre, y la
// primera ráfaga tras la gracia de 30 s (a los 32 s) funde la "B".
const random = () => 0;
const now = () => Date.now();

let playEffect: ReturnType<typeof vi.fn<AudioState['playEffect']>>;

beforeEach(() => {
  vi.useFakeTimers();
  playEffect = vi.fn<AudioState['playEffect']>();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.documentElement.style.removeProperty('--decor');
});

function renderSign() {
  const audio: AudioState = {
    settings: DEFAULT_AUDIO_SETTINGS,
    setSettings: () => undefined,
    playEffect,
    engine: null,
  };
  const view = render(
    <AudioStateContext value={audio}>
      <NeonSign random={random} now={now} />
    </AudioStateContext>,
  );
  const letters = () => [...view.container.querySelectorAll('.neon-letter')];
  const letter = (index: number) => {
    const element = letters()[index];
    if (element === undefined) throw new Error(`no hay letra ${String(index)}`);
    return element;
  };
  const fusedLetters = () => letters().filter((element) => element.classList.contains('is-fused'));
  return { ...view, letter, fusedLetters };
}

const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

/** De BACK (0-3) y NOSTALGIA: la "B" es la letra 0 entre las 13 letras. */
const B = 0;
const SECOND_LETTER = 1;

describe('NeonSign', () => {
  it('ninguna letra se funde en los primeros 30 s', () => {
    const sign = renderSign();
    wait(30_000);
    expect(sign.fusedLetters()).toHaveLength(0);
  });

  it('pasados 30 s, una ráfaga puede fundir una letra', () => {
    const sign = renderSign();
    wait(32_000);
    expect(sign.fusedLetters()).toEqual([sign.letter(B)]);
  });

  it('solo hay una letra fundida a la vez', () => {
    const sign = renderSign();
    wait(5 * 60_000);
    expect(sign.fusedLetters()).toHaveLength(1);
  });

  it('tres clics en total encienden la letra fundida, con un sonido por intento', () => {
    const sign = renderSign();
    wait(32_000);
    expect(playEffect).not.toHaveBeenCalled(); // los parpadeos al azar no suenan

    fireEvent.click(sign.letter(B));
    fireEvent.click(sign.letter(B));
    expect(sign.letter(B)).toHaveClass('is-fused');

    fireEvent.click(sign.letter(B));
    expect(sign.fusedLetters()).toHaveLength(0);
    expect(playEffect.mock.calls.map(([name]) => name)).toEqual(['spark-1', 'spark-2', 'ignite']);
  });

  it('los clics no tienen plazo: uno, un minuto de espera y dos más', () => {
    const sign = renderSign();
    wait(32_000);
    fireEvent.click(sign.letter(B));
    // Mientras está fundida, las ráfagas no funden otra ni le cambian la cuenta.
    wait(60_000);
    expect(sign.fusedLetters()).toEqual([sign.letter(B)]);
    fireEvent.click(sign.letter(B));
    fireEvent.click(sign.letter(B));
    expect(sign.fusedLetters()).toHaveLength(0);
  });

  it('los clics en otra letra no cuentan', () => {
    const sign = renderSign();
    wait(32_000);
    for (let i = 0; i < 3; i++) fireEvent.click(sign.letter(SECOND_LETTER));
    fireEvent.click(sign.letter(NOSTALGIA_START - 2));
    expect(sign.letter(B)).toHaveClass('is-fused');
    expect(playEffect).not.toHaveBeenCalled();
  });

  it('tras encenderla, otra letra (o la misma) puede volver a fundirse', () => {
    const sign = renderSign();
    wait(32_000);
    for (let i = 0; i < 3; i++) fireEvent.click(sign.letter(B));
    expect(sign.fusedLetters()).toHaveLength(0);
    wait(4_000);
    expect(sign.fusedLetters()).toHaveLength(1);
  });

  it('con movimiento reducido no se funde nada', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
    }));
    const sign = renderSign();
    wait(10 * 60_000);
    expect(sign.fusedLetters()).toHaveLength(0);
  });

  it('en una época clara (--decor: 0) no hay ráfagas ni fundidos', () => {
    document.documentElement.style.setProperty('--decor', '0');
    const sign = renderSign();
    wait(10 * 60_000);
    expect(sign.fusedLetters()).toHaveLength(0);
  });

  it('con la pestaña oculta no programa ráfagas', () => {
    const sign = renderSign();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(vi.getTimerCount()).toBe(0);
    wait(10 * 60_000);
    expect(sign.fusedLetters()).toHaveLength(0);
  });

  it('al desmontar no deja temporizadores', () => {
    const sign = renderSign();
    expect(vi.getTimerCount()).toBe(1);
    sign.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
