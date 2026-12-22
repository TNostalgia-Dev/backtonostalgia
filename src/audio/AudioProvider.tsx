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

  // Sin audio hasta que el jugador toque algo (spec game-audio). En captura,
  // antes que nadie: el primer toque puede ser el del coche, que ya suena.
  useEffect(() => {
    const unlock = () => {
      engine.unlock();
      for (const event of UNLOCK_EVENTS) window.removeEventListener(event, unlock, true);
    };
    for (const event of UNLOCK_EVENTS) window.addEventListener(event, unlock, true);
    return () => {
      for (const event of UNLOCK_EVENTS) window.removeEventListener(event, unlock, true);
    };
  }, [engine]);

  const setSettings = useCallback((next: AudioSettings) => {
    setSettingsState(next);
    saveAudioSettings(next);
  }, []);

  // Estable aunque cambien los ajustes (el motor ya los conoce).
  const playEffect = useCallback<AudioState['playEffect']>(
    (name, step) => {
      engine.playEffect(name, step);
    },
    [engine],
  );

  const playCar = useCallback<AudioState['playCar']>(
    (score) => {
      engine.playCar(score);
    },
    [engine],
  );

  const value = useMemo<AudioState>(
    () => ({ settings, setSettings, playEffect, playCar, engine }),
    [settings, setSettings, playEffect, playCar, engine],
  );

  return <AudioStateContext value={value}>{children}</AudioStateContext>;
}
