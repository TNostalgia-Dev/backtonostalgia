// Motor de audio con Web Audio API (design.md, decisión 12; spec game-audio):
//   * un único AudioContext, creado la primera vez que el jugador interactúa
//     (unlock); antes no suena nada;
//   * un bus (GainNode) de efectos que se silencia según el ajuste del jugador;
//   * efectos con osciladores y envolvente.
import { EFFECTS, type EffectName, type Note } from './effects';

const EFFECTS_VOLUME = 0.6;

export interface AudioSettings {
  effects: boolean;
}

export interface AudioEngine {
  /** Primera interacción del jugador: crea o reanuda el AudioContext. */
  unlock(): void;
  /** Reproduce un efecto (tras delay segundos). No hace nada sin unlock o con el sonido desactivado. */
  playEffect(name: EffectName, delay?: number): void;
  setSettings(settings: AudioSettings): void;
}

const DEFAULT_SETTINGS: AudioSettings = { effects: true };

export function createAudioEngine(
  createContext: () => AudioContext = () => new AudioContext(),
  initial: AudioSettings = DEFAULT_SETTINGS,
): AudioEngine {
  let context: AudioContext | null = null;
  let effectsBus: GainNode | null = null;
  let settings = initial;

  function applySettings() {
    if (context === null || effectsBus === null) return;
    effectsBus.gain.setValueAtTime(settings.effects ? EFFECTS_VOLUME : 0, context.currentTime);
  }

  function playNote(ctx: AudioContext, bus: AudioNode, note: Note, start: number) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.freq, start);
    if (note.slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(note.slideTo, start + note.duration);
    }
    // Envolvente: ataque rápido, caída y final suave.
    const end = start + note.duration;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(note.volume, start + 0.005);
    env.gain.exponentialRampToValueAtTime(
      note.volume * 0.6,
      start + Math.min(0.05, note.duration / 2),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(env);
    env.connect(bus);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  return {
    unlock() {
      if (context === null) {
        context = createContext();
        effectsBus = context.createGain();
        effectsBus.connect(context.destination);
        applySettings();
      }
      if (context.state === 'suspended') {
        void context.resume();
      }
    },

    playEffect(name, delay = 0) {
      if (context === null || effectsBus === null || !settings.effects) return;
      const start = context.currentTime + delay;
      for (const note of EFFECTS[name]) {
        playNote(context, effectsBus, note, start + note.at);
      }
    },

    setSettings(next) {
      settings = next;
      applySettings();
    },
  };
}
