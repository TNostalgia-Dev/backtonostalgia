import { createContext, useContext } from 'react';
import type { AudioEngine, AudioSettings } from './engine';
import type { Layer } from './carSounds';
import type { EffectName } from './effects';
import { DEFAULT_AUDIO_SETTINGS } from './settings';

export interface AudioState {
  settings: AudioSettings;
  setSettings: (settings: AudioSettings) => void;
  playEffect: (name: EffectName, step?: number) => void;
  playCar: (score: readonly Layer[]) => void;
  engine: AudioEngine | null;
}

const SILENT: AudioState = {
  settings: DEFAULT_AUDIO_SETTINGS,
  setSettings: () => undefined,
  playEffect: () => undefined,
  playCar: () => undefined,
  engine: null,
};

export const AudioStateContext = createContext<AudioState>(SILENT);

/** Audio del juego. Sin <AudioProvider> (tests) no suena nada. */
export function useAudio(): AudioState {
  return useContext(AudioStateContext);
}
