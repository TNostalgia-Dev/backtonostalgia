import { createContext, useContext, useEffect } from 'react';
import type { AudioEngine, AudioSettings } from './engine';
import type { EffectName } from './effects';
import { DEFAULT_AUDIO_SETTINGS } from './settings';

export interface AudioState {
  settings: AudioSettings;
  setSettings: (settings: AudioSettings) => void;
  playEffect: (name: EffectName, delay?: number) => void;
  engine: AudioEngine | null;
}

const SILENT: AudioState = {
  settings: DEFAULT_AUDIO_SETTINGS,
  setSettings: () => undefined,
  playEffect: () => undefined,
  engine: null,
};

export const AudioStateContext = createContext<AudioState>(SILENT);

/** Audio del juego. Sin <AudioProvider> (tests) no suena nada. */
export function useAudio(): AudioState {
  return useContext(AudioStateContext);
}

/** Música de fondo mientras la pantalla esté montada (inicio y pantalla final). */
export function useMusic(): void {
  const { engine } = useAudio();
  useEffect(() => {
    engine?.startMusic();
    return () => {
      engine?.stopMusic();
    };
  }, [engine]);
}
