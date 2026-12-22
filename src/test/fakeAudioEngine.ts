import { vi } from 'vitest';
import type { AudioEngine } from '../audio/engine';

/** AudioEngine que solo registra las llamadas. */
export function fakeAudioEngine() {
  return {
    unlock: vi.fn<AudioEngine['unlock']>(),
    playEffect: vi.fn<AudioEngine['playEffect']>(),
    playCar: vi.fn<AudioEngine['playCar']>(),
    setSettings: vi.fn<AudioEngine['setSettings']>(),
  } satisfies AudioEngine;
}
