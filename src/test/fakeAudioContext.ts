// AudioContext simulado: registra los nodos creados y las llamadas, sin sonido.
import { vi } from 'vitest';

function param(initial = 0) {
  return {
    value: initial,
    setValueAtTime: vi.fn(function (this: { value: number }, value: number) {
      this.value = value;
    }),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
}

export function fakeAudioContext(state: AudioContextState = 'suspended') {
  const oscillators: ReturnType<typeof oscillator>[] = [];
  const gains: ReturnType<typeof gain>[] = [];
  const destination = { name: 'destination' };

  function oscillator() {
    return {
      type: 'sine' as OscillatorType,
      frequency: param(440),
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
  }
  function gain() {
    return { gain: param(1), connect: vi.fn() };
  }

  const context = {
    state,
    currentTime: 0,
    destination,
    resume: vi.fn(() => {
      context.state = 'running';
      return Promise.resolve();
    }),
    createOscillator: vi.fn(() => {
      const node = oscillator();
      oscillators.push(node);
      return node;
    }),
    createGain: vi.fn(() => {
      const node = gain();
      gains.push(node);
      return node;
    }),
  };

  return {
    context: context as unknown as AudioContext,
    raw: context,
    oscillators,
    gains,
    destination,
  };
}
