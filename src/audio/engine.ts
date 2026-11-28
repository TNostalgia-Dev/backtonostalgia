// Motor de audio con Web Audio API (design.md, decisión 12; spec game-audio):
//   * un único AudioContext, creado la primera vez que el jugador interactúa
//     (unlock); antes no suena nada;
//   * dos buses (GainNode) separados, efectos y música, que se silencian
//     según los ajustes del jugador;
//   * efectos con osciladores y envolvente; música con un secuenciador que
//     programa las notas por adelantado con AudioContext.currentTime.
import { EFFECTS, type EffectName, type Note } from './effects';
import { midiToFreq, stepDuration, THEME, type Pattern } from './music';

const EFFECTS_VOLUME = 0.6;
const MUSIC_VOLUME = 0.18;
/** Cada cuánto mira el secuenciador (ms) y cuánto programa por adelantado (s). */
const SCHEDULER_INTERVAL_MS = 25;
const LOOKAHEAD_S = 0.12;

export interface AudioSettings {
  effects: boolean;
  music: boolean;
}

export interface AudioEngine {
  /** Primera interacción del jugador: crea o reanuda el AudioContext. */
  unlock(): void;
  /** Reproduce un efecto (tras delay segundos). No hace nada sin unlock o con los efectos desactivados. */
  playEffect(name: EffectName, delay?: number): void;
  /** Pide la música; empezará al desbloquear si aún no se ha interactuado. */
  startMusic(): void;
  stopMusic(): void;
  setSettings(settings: AudioSettings): void;
}

const DEFAULT_SETTINGS: AudioSettings = { effects: true, music: true };

export function createAudioEngine(
  createContext: () => AudioContext = () => new AudioContext(),
  initial: AudioSettings = DEFAULT_SETTINGS,
  pattern: Pattern = THEME,
): AudioEngine {
  let context: AudioContext | null = null;
  let effectsBus: GainNode | null = null;
  let musicBus: GainNode | null = null;
  let settings = initial;
  let musicWanted = false;
  let scheduler: number | null = null;
  let nextStep = 0;
  let nextTime = 0;

  function applySettings() {
    if (context === null || effectsBus === null || musicBus === null) return;
    effectsBus.gain.setValueAtTime(settings.effects ? EFFECTS_VOLUME : 0, context.currentTime);
    musicBus.gain.setValueAtTime(settings.music ? MUSIC_VOLUME : 0, context.currentTime);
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

  function scheduleMusic() {
    if (context === null || musicBus === null) return;
    const step = stepDuration(pattern.bpm);
    while (nextTime < context.currentTime + LOOKAHEAD_S) {
      const index = nextStep % pattern.melody.length;
      const melody = pattern.melody[index];
      const bass = pattern.bass[index];
      if (melody != null) {
        playNote(
          context,
          musicBus,
          { freq: midiToFreq(melody), at: 0, duration: step * 0.9, type: 'square', volume: 0.3 },
          nextTime,
        );
      }
      if (bass != null) {
        playNote(
          context,
          musicBus,
          { freq: midiToFreq(bass), at: 0, duration: step * 1.8, type: 'triangle', volume: 0.5 },
          nextTime,
        );
      }
      nextStep += 1;
      nextTime += step;
    }
  }

  function startScheduler() {
    if (context === null || scheduler !== null) return;
    nextStep = 0;
    nextTime = context.currentTime + 0.05;
    scheduleMusic();
    scheduler = window.setInterval(scheduleMusic, SCHEDULER_INTERVAL_MS);
  }

  function stopScheduler() {
    if (scheduler !== null) {
      window.clearInterval(scheduler);
      scheduler = null;
    }
  }

  return {
    unlock() {
      if (context === null) {
        context = createContext();
        effectsBus = context.createGain();
        musicBus = context.createGain();
        effectsBus.connect(context.destination);
        musicBus.connect(context.destination);
        applySettings();
      }
      if (context.state === 'suspended') {
        void context.resume();
      }
      if (musicWanted && settings.music) startScheduler();
    },

    playEffect(name, delay = 0) {
      if (context === null || effectsBus === null || !settings.effects) return;
      const start = context.currentTime + delay;
      for (const note of EFFECTS[name]) {
        playNote(context, effectsBus, note, start + note.at);
      }
    },

    startMusic() {
      musicWanted = true;
      if (settings.music) startScheduler();
    },

    stopMusic() {
      musicWanted = false;
      stopScheduler();
    },

    setSettings(next) {
      settings = next;
      applySettings();
      if (!settings.music) {
        stopScheduler();
      } else if (musicWanted) {
        startScheduler();
      }
    },
  };
}
