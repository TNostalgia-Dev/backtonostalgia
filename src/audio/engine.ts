// Motor de audio con Web Audio API (design.md, decisión 12; spec game-audio):
//   * un único AudioContext, creado la primera vez que el jugador interactúa
//     (unlock); antes no suena nada;
//   * un bus (GainNode) de efectos que se silencia según el ajuste del jugador;
//   * efectos (effects.ts) y sonidos del coche (carSounds.ts) como capas de
//     oscilador o ruido con filtro, trémolo, eco y curvas; los del coche, de
//     uno en uno (design.md de sonido-realista-coche, decisiones 1, 3 y 6).
import { CAR_CUT_S, type Curve, type Layer } from './carSounds';
import { EFFECTS, transpose, type EffectName } from './effects';

const EFFECTS_VOLUME = 0.6;
/** Volumen de los sonidos del coche frente a los efectos de la interfaz. */
const CAR_VOLUME = 0.8;
/** Segundos del buffer de ruido blanco, tocado en bucle. */
const NOISE_S = 2;
/** Eco común: retardo, realimentación y corte de agudos de cada repetición. */
const ECHO_S = 0.14;
const ECHO_FEEDBACK = 0.3;
const ECHO_LOWPASS = 3000;

export interface AudioSettings {
  effects: boolean;
}

export interface AudioEngine {
  /** Primera interacción del jugador: crea o reanuda el AudioContext. */
  unlock(): void;
  /** Reproduce un efecto, subido step semitonos. No hace nada sin unlock o con el sonido desactivado. */
  playEffect(name: EffectName, step?: number): void;
  /** Toca un sonido del coche y calla el anterior. Igual que playEffect sin unlock o sin sonido. */
  playCar(score: readonly Layer[]): void;
  setSettings(settings: AudioSettings): void;
}

const DEFAULT_SETTINGS: AudioSettings = { effects: true };

export function createAudioEngine(
  createContext: () => AudioContext = () => new AudioContext(),
  initial: AudioSettings = DEFAULT_SETTINGS,
): AudioEngine {
  let context: AudioContext | null = null;
  let effectsBus: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let echo: AudioNode | null = null;
  let car: { out: GainNode; sources: AudioScheduledSourceNode[] } | null = null;
  let settings = initial;

  function applySettings() {
    if (context === null || effectsBus === null) return;
    effectsBus.gain.setValueAtTime(settings.effects ? EFFECTS_VOLUME : 0, context.currentTime);
  }

  function playLayer(ctx: AudioContext, out: AudioNode, layer: Layer, t0: number) {
    let source: AudioScheduledSourceNode;
    let start = (when: number) => {
      source.start(when);
    };
    if (layer.source === 'noise') {
      const buffer = ctx.createBufferSource();
      buffer.buffer = noise;
      buffer.loop = true;
      // Cada capa empieza en otro punto del ruido, para que no sumen el mismo.
      const offset = Math.random() * NOISE_S;
      start = (when) => {
        buffer.start(when, offset);
      };
      source = buffer;
    } else {
      const osc = ctx.createOscillator();
      osc.type = layer.source;
      if (layer.freq) curve(osc.frequency, layer.freq, t0);
      source = osc;
    }
    const sources = [source];
    let node: AudioNode = source;
    if (layer.filter) {
      const filter = ctx.createBiquadFilter();
      filter.type = layer.filter.type;
      if (layer.filter.q !== undefined) filter.Q.value = layer.filter.q;
      curve(filter.frequency, layer.filter.freq, t0);
      node.connect(filter);
      node = filter;
    }
    if (layer.tremolo) {
      // El LFO mueve la ganancia entre 1 − 2·depth y 1.
      const tremolo = ctx.createGain();
      tremolo.gain.value = 1 - layer.tremolo.depth;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = layer.tremolo.hz;
      const depth = ctx.createGain();
      depth.gain.value = layer.tremolo.depth;
      lfo.connect(depth);
      depth.connect(tremolo.gain);
      node.connect(tremolo);
      node = tremolo;
      sources.push(lfo);
    }
    const env = ctx.createGain();
    env.gain.value = 0;
    curve(env.gain, layer.gain, t0);
    node.connect(env);
    env.connect(out);
    if (layer.echo !== undefined && echo !== null) {
      const send = ctx.createGain();
      send.gain.value = layer.echo;
      env.connect(send);
      send.connect(echo);
    }
    start(t0 + layer.at);
    for (const s of sources.slice(1)) s.start(t0 + layer.at);
    for (const s of sources) s.stop(t0 + layer.until);
    return sources;
  }

  /** Calla el sonido del coche en marcha, en CAR_CUT_S. */
  function stopCar(ctx: AudioContext) {
    if (car === null) return;
    const now = ctx.currentTime;
    const gain = car.out.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0, now + CAR_CUT_S);
    for (const source of car.sources) source.stop(now + CAR_CUT_S);
    car = null;
  }

  return {
    unlock() {
      if (context === null) {
        context = createContext();
        effectsBus = context.createGain();
        effectsBus.connect(context.destination);
        noise = whiteNoise(context);
        echo = echoBus(context, effectsBus);
        applySettings();
      }
      if (context.state === 'suspended') {
        void context.resume();
      }
    },

    playEffect(name, step = 0) {
      if (context === null || effectsBus === null || !settings.effects) return;
      const t0 = context.currentTime;
      for (const layer of transpose(EFFECTS[name], step)) {
        playLayer(context, effectsBus, layer, t0);
      }
    },

    playCar(score) {
      if (context === null || effectsBus === null || !settings.effects) return;
      stopCar(context);
      const out = context.createGain();
      out.gain.value = CAR_VOLUME;
      out.connect(effectsBus);
      const t0 = context.currentTime;
      const ctx = context;
      car = { out, sources: score.flatMap((layer) => playLayer(ctx, out, layer, t0)) };
    },

    setSettings(next) {
      settings = next;
      applySettings();
    },
  };
}

/** Programa una curva: el primer punto fijo y rampas lineales hasta los siguientes. */
function curve(param: AudioParam, points: Curve, t0: number) {
  const [first, ...rest] = points;
  if (first === undefined) return;
  param.setValueAtTime(first[1], t0 + first[0]);
  for (const [t, value] of rest) param.linearRampToValueAtTime(value, t0 + t);
}

function whiteNoise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, NOISE_S * ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Eco común: entra, se repite cada ECHO_S perdiendo agudos y sale al bus. */
function echoBus(ctx: AudioContext, bus: AudioNode): AudioNode {
  const input = ctx.createGain();
  const delay = ctx.createDelay(1);
  delay.delayTime.value = ECHO_S;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = ECHO_LOWPASS;
  const feedback = ctx.createGain();
  feedback.gain.value = ECHO_FEEDBACK;
  input.connect(delay);
  delay.connect(lowpass);
  lowpass.connect(feedback);
  feedback.connect(delay);
  lowpass.connect(bus);
  return input;
}
