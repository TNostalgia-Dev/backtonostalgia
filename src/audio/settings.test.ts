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
  it('por defecto, efectos y música activados', () => {
    expect(loadAudioSettings()).toEqual({ effects: true, music: true });
  });

  it('se recuerdan en el navegador', () => {
    saveAudioSettings({ effects: true, music: false });
    expect(localStorage.getItem(AUDIO_SETTINGS_KEY)).toBe('{"effects":true,"music":false}');
    expect(loadAudioSettings()).toEqual({ effects: true, music: false });
  });

  it('usa la clave de la app (se borra con "Borrar mis datos")', () => {
    expect(AUDIO_SETTINGS_KEY).toBe('bn:audio');
  });

  it('ignora datos estropeados', () => {
    localStorage.setItem(AUDIO_SETTINGS_KEY, '{no es json');
    expect(loadAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
    localStorage.setItem(AUDIO_SETTINGS_KEY, '{"music":"no"}');
    expect(loadAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it('funciona sin almacenamiento disponible', () => {
    expect(loadAudioSettings(null)).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(() => {
      saveAudioSettings({ effects: false, music: false }, null);
    }).not.toThrow();
  });

  it('si no se puede guardar, no falla', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    } as unknown as Storage;
    expect(() => {
      saveAudioSettings({ effects: false, music: false }, full);
    }).not.toThrow();
  });
});
