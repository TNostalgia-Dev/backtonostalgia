import { vi } from 'vitest';
import type { AudioEngine } from '../audio/engine';

/** AudioEngine que solo registra las llamadas. */
export function fakeAudioEngine() {
  return {
    unlock: vi.fn<AudioEngine['unlock']>(),
    playEffect: vi.fn<AudioEngine['playEffect']>(),
    startMusic: vi.fn<AudioEngine['startMusic']>(),
    stopMusic: vi.fn<AudioEngine['stopMusic']>(),
    setSettings: vi.fn<AudioEngine['setSettings']>(),
  } satisfies AudioEngine;
}
