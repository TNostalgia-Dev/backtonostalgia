// Ajustes de audio del jugador, guardados en ese navegador (spec game-audio).
// Usan el prefijo de la app para borrarse con "Borrar mis datos".
import { APP_STORAGE_PREFIX } from '../lib/localData';
import type { AudioSettings } from './engine';

export const AUDIO_SETTINGS_KEY = `${APP_STORAGE_PREFIX}audio`;

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = { effects: true };

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    // Navegación privada o almacenamiento bloqueado.
    return null;
  }
}

export function loadAudioSettings(store: Storage | null = storage()): AudioSettings {
  try {
    const raw = store?.getItem(AUDIO_SETTINGS_KEY);
    if (raw == null) return DEFAULT_AUDIO_SETTINGS;
    // Solo cuenta "effects": un "music" guardado de antes se ignora.
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      effects:
        typeof parsed.effects === 'boolean' ? parsed.effects : DEFAULT_AUDIO_SETTINGS.effects,
    };
  } catch {
    return DEFAULT_AUDIO_SETTINGS;
  }
}

export function saveAudioSettings(
  settings: AudioSettings,
  store: Storage | null = storage(),
): void {
  try {
    store?.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Si no se puede guardar, el ajuste vale solo para esta visita.
  }
}
