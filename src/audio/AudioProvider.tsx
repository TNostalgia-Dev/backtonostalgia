import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AudioStateContext, type AudioState } from './audioContext';
import type { AudioEngine, AudioSettings } from './engine';
import { loadAudioSettings, saveAudioSettings } from './settings';

const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchstart'] as const;

interface AudioProviderProps {
  engine: AudioEngine;
  children: ReactNode;
}

/** Desbloquea el audio en la primera interacción y guarda los ajustes del jugador. */
export function AudioProvider({ engine, children }: AudioProviderProps) {
  const [settings, setSettingsState] = useState<AudioSettings>(() => loadAudioSettings());

  useEffect(() => {
    engine.setSettings(settings);
  }, [engine, settings]);

  // Sin audio hasta que el jugador toque algo (spec game-audio).
  useEffect(() => {
    const unlock = () => {
      engine.unlock();
      for (const event of UNLOCK_EVENTS) window.removeEventListener(event, unlock);
    };
    for (const event of UNLOCK_EVENTS) window.addEventListener(event, unlock);
    return () => {
      for (const event of UNLOCK_EVENTS) window.removeEventListener(event, unlock);
    };
  }, [engine]);

  const setSettings = useCallback((next: AudioSettings) => {
    setSettingsState(next);
    saveAudioSettings(next);
  }, []);

  // Estable aunque cambien los ajustes (el motor ya los conoce).
  const playEffect = useCallback<AudioState['playEffect']>(
    (name, delay) => {
      engine.playEffect(name, delay);
    },
    [engine],
  );

  const value = useMemo<AudioState>(
    () => ({ settings, setSettings, playEffect, engine }),
    [settings, setSettings, playEffect, engine],
  );

  return <AudioStateContext value={value}>{children}</AudioStateContext>;
}
