// El coche del escenario (spec scene-car): un DeLorean visto desde detrás
// (public/delorean.webp, sacado de docs/delorean-original.png), que circula
// por la autopista y protagoniza el salto: arranca, despega a un lado, carga
// vibrando con los escapes encendidos y se dispara por el túnel. Tras el destello deja dos surcos de
// fuego en el suelo que se apagan poco a poco. Lee en cada fotograma el estado que anima runWarp (scene.ts) y calcula su pose
// con car.ts; aquí solo se dibuja. Mismo esqueleto que NeonRoad: canvas a
// pantalla completa, pausa con la pestaña oculta y un solo fotograma con
// movimiento reducido. Al pulsarlo en crucero, vuela con chorros de hidrógeno
// (runHop, design.md de coche-volador), con su sonido (spec game-audio).
import { useEffect, useRef } from 'react';
import { useAudio } from '../audio/audioContext';
import { hopScore } from '../audio/carSounds';
import { prefersReducedMotion } from '../game/travel';
import {
  CAR_BOX,
  carPoint,
  carPose,
  cruiseBox,
  fireTracks,
  hitsCar,
  hopBrakeAt,
  hopJetList,
  hopJets,
  RIBBON_MS,
  stepFlames,
  stepHeat,
  stepRibbon,
  stepTrail,
  stepVapor,
  STILL_WARP,
  trailWarp,
  wheelStreaks,
  VENTS,
  type CarPose,
  type Jet,
  type Particle,
  type RibbonPoint,
  type Streak,
} from './car';
import {
  carCharge,
  carEntry,
  carHop,
  carLand,
  carLift,
  carRoll,
  carShot,
  carSide,
  carSway,
  hopReady,
  HORIZON,
  runHop,
  warp,
} from './scene';

/** Imagen del coche: recortada a su contorno, con la proporción de CAR_BOX. */
const CAR_SRC = `${import.meta.env.BASE_URL}delorean.webp`;
const EMITTERS = VENTS.map((v) => [v.x + v.w / 2, v.y + v.h / 2] as const);

interface CarColors {
  /** Halo del coche. */
  glow: string;
  trail: string;
  /** Estelas de las ruedas: accent-2, para no confundirse con las líneas de la autopista. */
  streak: string;
}
const BASE_COLORS: CarColors = {
  glow: '#ff2fb9',
  trail: 'rgb(255 47 185 / 0.75)',
  streak: '#ffd23f',
};

/** Colores del tema, leídos en cada fotograma para seguir la época. */
function themeColors(style: CSSStyleDeclaration): CarColors {
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    glow: read('--color-accent', BASE_COLORS.glow),
    trail: read('--road-2', BASE_COLORS.trail),
    streak: read('--color-accent-2', BASE_COLORS.streak),
  };
}

function drawTrail(ctx: CanvasRenderingContext2D, particles: readonly Particle[], color: string) {
  ctx.fillStyle = color;
  for (const p of particles) {
    const u = p.life / p.max;
    ctx.globalAlpha = 0.7 * (1 - u);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.2 + u * 2.4, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Estelas de las ruedas: líneas finas que se desvanecen hacia el borde. */
function drawStreaks(ctx: CanvasRenderingContext2D, streaks: readonly Streak[], color: string) {
  if (streaks.length === 0) return;
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 4;
  for (const s of streaks) {
    const gradient = ctx.createLinearGradient(s.x1, s.y1, s.x2, s.y2);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    ctx.globalAlpha = Math.min(1, 0.4 + s.strength);
    ctx.strokeStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Fuego del suelo, con los colores del rótulo (--sun: amarillo, naranja y
 * rosa): surcos encendidos y llamas que pasan de amarillo a rosa al apagarse.
 * Suma luz ('lighter'), como el fuego de verdad.
 */
const FIRE = { core: '#ffe14a', mid: '#ff8a1f', edge: '#ff2fb9' } as const;

function drawFire(
  ctx: CanvasRenderingContext2D,
  tracks: readonly Streak[],
  flames: readonly Particle[],
  heat: number,
  h: number,
) {
  if (tracks.length === 0 && flames.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.shadowColor = FIRE.mid;
  ctx.shadowBlur = 12;
  for (const track of tracks) {
    const gradient = ctx.createLinearGradient(track.x1, track.y1, track.x2, track.y2);
    gradient.addColorStop(0, FIRE.core);
    gradient.addColorStop(0.5, FIRE.mid);
    gradient.addColorStop(1, FIRE.edge);
    ctx.globalAlpha = 0.85 * heat;
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2 + 2 * heat;
    ctx.beginPath();
    ctx.moveTo(track.x1, track.y1);
    ctx.lineTo(track.x2, track.y2);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  for (const p of flames) {
    const u = p.life / p.max;
    ctx.fillStyle = u < 0.3 ? FIRE.core : u < 0.65 ? FIRE.mid : FIRE.edge;
    ctx.globalAlpha = (1 - u) * Math.min(1, 0.3 + heat);
    // Más grandes cuanto más cerca de la cámara (más abajo).
    const near = Math.max(0, (p.y - h * HORIZON) / (h * (1 - HORIZON)));
    ctx.beginPath();
    ctx.arc(p.x, p.y, (1.5 + 4 * near) * (1 - 0.5 * u), 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Estela de luz de cada escape a toda velocidad: un halo rosa ancho y un núcleo
 * amarillo fino, que se estrechan y se apagan con la edad de cada tramo.
 */
function drawRibbons(
  ctx: CanvasRenderingContext2D,
  ribbons: readonly (readonly RibbonPoint[])[],
  scale: number,
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const [color, width, alpha] of [
    [FIRE.edge, 5, 0.35],
    [FIRE.core, 1.6, 0.9],
  ] as const) {
    ctx.strokeStyle = color;
    for (const points of ribbons) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (a === undefined || b === undefined) continue;
        const life = 1 - b.age / RIBBON_MS;
        ctx.globalAlpha = alpha * life * life;
        ctx.lineWidth = width * scale * (0.3 + 0.7 * life);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/**
 * Escapes encendidos al cargar y a toda velocidad: cada bloque se ilumina entero, con un borde
 * naranja y el centro amarillo, parpadeando. Suma luz, así que la rejilla del
 * bloque se sigue viendo.
 */
function drawVents(ctx: CanvasRenderingContext2D, pose: CarPose, strength: number) {
  if (strength <= 0.01 || !pose.visible) return;
  const k = pose.width / CAR_BOX.w;
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.tilt);
  ctx.scale(k, k);
  ctx.translate(-CAR_BOX.w / 2, -CAR_BOX.h / 2);
  ctx.globalCompositeOperation = 'lighter';
  ctx.shadowColor = FIRE.mid;
  ctx.shadowBlur = 10;
  for (const vent of VENTS) {
    const flicker = 0.75 + 0.25 * Math.random();
    ctx.globalAlpha = 0.5 * strength * flicker;
    ctx.fillStyle = FIRE.mid;
    ctx.fillRect(vent.x, vent.y, vent.w, vent.h);
    ctx.globalAlpha = 0.6 * strength * flicker;
    ctx.fillStyle = FIRE.core;
    ctx.fillRect(vent.x + 3, vent.y + 3, vent.w - 6, vent.h - 6);
  }
  ctx.restore();
}

/**
 * Vuelo al pulsar el coche (design.md de coche-volador, decisiones 3 y 5).
 * Un toque sobre cualquiera de estos no lo hace volar: el clic es suyo.
 */
const INTERACTIVE =
  'a, button, input, textarea, select, label, summary, dialog, [role="button"], [role="link"], [contenteditable]';
/**
 * ¿Cae el punto sobre las letras de un texto del elemento? El elemento es el
 * más profundo bajo el punto (event.target), así que bastan sus hijos de texto.
 */
function overText(el: Element, x: number, y: number): boolean {
  const range = document.createRange();
  for (const node of el.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
    }
  }
  return false;
}

/** Color sin nada que pintar (también el valor vacío de jsdom). */
function clear(color: string): boolean {
  return color === '' || color === 'transparent' || /[,/]\s*0\)$/.test(color);
}

/** ¿Pinta algo el elemento: fondo, borde, sombra o filtro de fondo? */
function paints(el: Element): boolean {
  if (
    el instanceof HTMLImageElement ||
    el instanceof HTMLVideoElement ||
    el instanceof HTMLCanvasElement ||
    el instanceof SVGElement
  ) {
    return true;
  }
  const s = getComputedStyle(el);
  // Sin nada: '' o 'none' (jsdom da 'currentcolor none' para box-shadow).
  const set = (value: string) => value !== '' && !/\bnone$/.test(value);
  const border = ['top', 'right', 'bottom', 'left'].some(
    (side) =>
      parseFloat(s.getPropertyValue(`border-${side}-width`)) > 0 &&
      s.getPropertyValue(`border-${side}-style`) !== 'none' &&
      !clear(s.getPropertyValue(`border-${side}-color`)),
  );
  return (
    border ||
    !clear(s.backgroundColor) ||
    set(s.backgroundImage) ||
    set(s.borderImageSource) ||
    set(s.boxShadow) ||
    set(s.backdropFilter)
  );
}

/**
 * ¿Hay contenido en el punto? Las letras de un texto del elemento pulsado, o
 * algo que pinte (tarjeta, dock, imagen...) entre él y body. body y html
 * pintan el fondo de la página, que está detrás del coche: no cuentan.
 */
function overContent(target: Element, x: number, y: number): boolean {
  if (overText(target, x, y)) return true;
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (el === document.documentElement) break;
    if (paints(el)) return true;
  }
  return false;
}

/**
 * Caja del coche en crucero en --car-top y --car-bottom (px de la ventana):
 * la portada pone su botón justo debajo (spec daily-challenge).
 */
function publishCarBox(w: number, h: number) {
  if (h <= 0) return;
  const { top, bottom } = cruiseBox(w, h);
  const root = document.documentElement.style;
  root.setProperty('--car-top', `${String(top)}px`);
  root.setProperty('--car-bottom', `${String(bottom)}px`);
}

function unpublishCarBox() {
  const root = document.documentElement.style;
  root.removeProperty('--car-top');
  root.removeProperty('--car-bottom');
}

/** Hidrógeno: llama azul pálida, casi invisible, y vapor blanco. No sigue a la época. */
const H2 = { flame: '#bfe3ff', vapor: 'rgb(255 255 255 / 0.5)' } as const;

/**
 * Recorta lo que se pinte a partir de aquí por encima de y (el suelo): ni el
 * vapor ni las llamas se ven por debajo (design.md de coche-volador-alto,
 * decisión 6). Cerrar con ctx.restore().
 */
function clipAbove(ctx: CanvasRenderingContext2D, w: number, y: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, y);
  ctx.clip();
}

/** Vapor de los chorros: blanco translúcido, que crece y se apaga. */
function drawVapor(ctx: CanvasRenderingContext2D, vapor: readonly Particle[], k: number) {
  if (vapor.length === 0) return;
  ctx.fillStyle = H2.vapor;
  for (const p of vapor) {
    const u = p.life / p.max;
    ctx.globalAlpha = 0.8 * (1 - u);
    ctx.beginPath();
    ctx.arc(p.x, p.y, (2 + 8 * u) * k, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Llama de cada chorro: corta, azul pálida, parpadeando. Suma luz. */
function drawJets(ctx: CanvasRenderingContext2D, jets: readonly Jet[], k: number) {
  if (jets.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5 * k;
  for (const j of jets) {
    const length = 16 * k * j.strength * (0.8 + 0.4 * Math.random());
    const gradient = ctx.createLinearGradient(j.x, j.y, j.x + j.dx * length, j.y + j.dy * length);
    gradient.addColorStop(0, H2.flame);
    gradient.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.8 * j.strength;
    ctx.strokeStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(j.x, j.y);
    ctx.lineTo(j.x + j.dx * length, j.y + j.dy * length);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  pose: CarPose,
  image: HTMLImageElement,
  colors: CarColors,
) {
  // Hasta que carga la imagen no se dibuja nada.
  if (!pose.visible || !image.complete || image.naturalWidth === 0) return;
  const height = pose.width * (CAR_BOX.h / CAR_BOX.w);
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.tilt);
  ctx.shadowColor = colors.glow;
  ctx.shadowBlur = 6 * pose.glow;
  ctx.drawImage(image, -pose.width / 2, -height / 2, pose.width, height);
  ctx.restore();
}

export function DeLorean() {
  const ref = useRef<HTMLCanvasElement>(null);
  // En una ref, para no rehacer el canvas si cambia el audio.
  const { playCar } = useAudio();
  const playCarRef = useRef(playCar);
  useEffect(() => {
    playCarRef.current = playCar;
  }, [playCar]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const image = new Image();
    image.src = CAR_SRC;

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      publishCarBox(w, h);
    };
    resize();
    const style = getComputedStyle(document.documentElement);

    if (prefersReducedMotion()) {
      // Aparcado: un solo fotograma en su sitio de crucero.
      const redraw = () => {
        resize();
        ctx.clearRect(0, 0, w, h);
        const pose = carPose({
          w,
          h,
          warp: 0,
          lift: 0,
          charge: 0,
          shot: 0,
          sway: 0,
          side: 1,
          entry: 1,
          time: 0,
        });
        drawCar(ctx, pose, image, themeColors(style));
      };
      redraw();
      image.addEventListener('load', redraw);
      const era = new MutationObserver(redraw);
      era.observe(document.documentElement, { attributeFilter: ['data-era'] });
      window.addEventListener('resize', redraw);
      return () => {
        era.disconnect();
        image.removeEventListener('load', redraw);
        window.removeEventListener('resize', redraw);
        unpublishCarBox();
      };
    }

    const particles: Particle[] = [];
    const flames: Particle[] = [];
    const vapor: Particle[] = [];
    let lastPose: CarPose | null = null;
    const ribbons: RibbonPoint[][] = EMITTERS.map(() => []);
    let heat = 0;
    let frame = 0;
    let last: number | null = null;
    const tick = (time: number) => {
      const dt = last === null ? 0 : Math.min(64, time - last);
      last = time;
      const warpValue = warp.get();
      const lift = carLift.get();
      const entry = carEntry.get();
      const charge = carCharge.get();
      const shot = carShot.get();
      const hop = carHop.get();
      const pose = carPose({
        w,
        h,
        warp: warpValue,
        lift,
        charge,
        shot,
        sway: carSway.get(),
        side: carSide.get(),
        entry,
        hop,
        roll: carRoll.get(),
        land: carLand.get(),
        time,
      });
      lastPose = pose;
      const k = pose.width / CAR_BOX.w;
      const { down, spin } = hopJets(hop, carHop.getVelocity(), carRoll.get(), hopBrakeAt(w, h));
      const jets = hopJetList(pose, down, spin);
      // El suelo: la línea de las ruedas en reposo (solo se vuela desde crucero).
      const groundY = cruiseBox(w, h).bottom;
      stepVapor(vapor, dt, jets, groundY);
      const streaks = wheelStreaks(pose, w, h, warpValue, lift, entry);
      const emitters = pose.visible ? EMITTERS.map(([bx, by]) => carPoint(pose, bx, by)) : [];
      stepTrail(particles, dt, trailWarp(warpValue, lift), emitters);
      // Los escapes se encienden al cargar y van a tope a toda velocidad,
      // con la estela de luz saliendo hacia la cámara como las estrellas.
      const full = lift > 0 && (shot > 0 || warpValue >= STILL_WARP);
      const jet = full ? 1 : charge;
      const fade = { x: w / 2, y: h * HORIZON };
      ribbons.forEach((points, i) =>
        stepRibbon(points, dt, full ? (emitters[i] ?? null) : null, fade),
      );
      heat = stepHeat(heat, dt, entry);
      const tracks = fireTracks(pose, w, h, heat);
      stepFlames(flames, dt, heat, tracks);
      const colors = themeColors(style);
      ctx.clearRect(0, 0, w, h);
      drawFire(ctx, tracks, flames, heat, h);
      drawStreaks(ctx, streaks, colors.streak);
      drawTrail(ctx, particles, colors.trail);
      clipAbove(ctx, w, groundY);
      drawVapor(ctx, vapor, k);
      ctx.restore();
      drawCar(ctx, pose, image, colors);
      clipAbove(ctx, w, groundY);
      drawJets(ctx, jets, k);
      ctx.restore();
      drawVents(ctx, pose, jet);
      // En vuelo, la estela de luz va por encima del coche.
      drawRibbons(ctx, ribbons, pose.scale);
      frame = window.requestAnimationFrame(tick);
    };
    const start = () => {
      last = null;
      frame = window.requestAnimationFrame(tick);
    };
    // En segundo plano no se dibuja nada.
    const onVisibility = () => {
      window.cancelAnimationFrame(frame);
      if (!document.hidden) start();
    };
    // Un toque sobre el coche, fuera de lo interactivo y de cualquier contenido, lo hace
    // volar; con el ratón encima, el puntero es una mano. Lo del texto va lo
    // último: solo se mira si el punto ya cae en el coche.
    const flies = ({ target, clientX: x, clientY: y }: PointerEvent) =>
      lastPose !== null &&
      hopReady() &&
      target instanceof Element &&
      !target.closest(INTERACTIVE) &&
      hitsCar(lastPose, x, y) &&
      !overContent(target, x, y);
    let hand = false;
    const setCursor = (on: boolean) => {
      if (on === hand) return;
      hand = on;
      document.body.style.cursor = on ? 'pointer' : '';
    };
    const onPointerMove = (event: PointerEvent) => {
      setCursor(flies(event));
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.isPrimary && event.button === 0 && flies(event)) {
        const brakeAt = hopBrakeAt(w, h);
        playCarRef.current(hopScore(brakeAt));
        void runHop(brakeAt);
      }
      setCursor(flies(event));
    };
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointermove', onPointerMove);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointermove', onPointerMove);
      setCursor(false);
      unpublishCarBox();
    };
  }, []);

  return <canvas ref={ref} className="scene-car" aria-hidden="true" />;
}
