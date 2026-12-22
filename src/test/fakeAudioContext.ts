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
    cancelScheduledValues: vi.fn(),
  };
}

export function fakeAudioContext(state: AudioContextState = 'suspended') {
  const oscillators: ReturnType<typeof oscillator>[] = [];
  const gains: ReturnType<typeof gain>[] = [];
  const bufferSources: ReturnType<typeof bufferSource>[] = [];
  const filters: ReturnType<typeof filter>[] = [];
  const delays: { delayTime: ReturnType<typeof param>; connect: ReturnType<typeof vi.fn> }[] = [];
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
  function bufferSource() {
    return {
      buffer: null as unknown,
      loop: false,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
  }
  function filter() {
    return {
      type: 'lowpass' as BiquadFilterType,
      frequency: param(350),
      Q: param(1),
      connect: vi.fn(),
    };
  }

  const context = {
    state,
    currentTime: 0,
    sampleRate: 8000,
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
    createBuffer: vi.fn((channels: number, length: number) => {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { length, getChannelData: (channel: number) => data[channel] };
    }),
    createBufferSource: vi.fn(() => {
      const node = bufferSource();
      bufferSources.push(node);
      return node;
    }),
    createDelay: vi.fn(() => {
      const node = { delayTime: param(0), connect: vi.fn() };
      delays.push(node);
      return node;
    }),
    createBiquadFilter: vi.fn(() => {
      const node = filter();
      filters.push(node);
      return node;
    }),
  };

  return {
    context: context as unknown as AudioContext,
    raw: context,
    oscillators,
    gains,
    bufferSources,
    filters,
    delays,
    destination,
  };
}
