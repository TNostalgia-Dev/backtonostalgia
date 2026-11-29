import { afterEach, describe, expect, it } from 'vitest';
import {
  AUDIO_SETTINGS_KEY,
  DEFAULT_AUDIO_SETTINGS,
  loadAudioSettings,
  saveAudioSettings,
} from './settings';

afterEach(() => {
  localStorage.clear();
});

describe('ajustes de audio', () => {
  it('por defecto, el sonido está activado', () => {
    expect(loadAudioSettings()).toEqual({ effects: true });
  });

  it('se recuerdan en el navegador', () => {
    saveAudioSettings({ effects: false });
    expect(localStorage.getItem(AUDIO_SETTINGS_KEY)).toBe('{"effects":false}');
    expect(loadAudioSettings()).toEqual({ effects: false });
  });

  it('ignora el ajuste de música guardado antes de quitarla', () => {
    localStorage.setItem(AUDIO_SETTINGS_KEY, '{"effects":true,"music":false}');
    expect(loadAudioSettings()).toEqual({ effects: true });
    localStorage.setItem(AUDIO_SETTINGS_KEY, '{"effects":false,"music":true}');
    expect(loadAudioSettings()).toEqual({ effects: false });
  });

  it('usa la clave de la app (se borra con "Borrar mis datos")', () => {
    expect(AUDIO_SETTINGS_KEY).toBe('bn:audio');
  });

  it('ignora datos estropeados', () => {
    localStorage.setItem(AUDIO_SETTINGS_KEY, '{no es json');
    expect(loadAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
    localStorage.setItem(AUDIO_SETTINGS_KEY, '{"effects":"no"}');
    expect(loadAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it('funciona sin almacenamiento disponible', () => {
    expect(loadAudioSettings(null)).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(() => {
      saveAudioSettings({ effects: false }, null);
    }).not.toThrow();
  });

  it('si no se puede guardar, no falla', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    } as unknown as Storage;
    expect(() => {
      saveAudioSettings({ effects: false }, full);
    }).not.toThrow();
  });
});
