// Cielo: estrellas que titilan, alguna fugaz y, en el salto entre preguntas,
// estelas hacia el jugador (design.md de juego-vivo, decisión 3). Se dibuja en
// canvas porque cada estrella se estira en la dirección de su radio. La
// velocidad la marca warp (scene.ts): con ella entran más estrellas finas y, a
// partir de cierta velocidad, las del túnel bajo el horizonte, donde la
// autopista se retira. Con movimiento reducido, un fotograma fijo.
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../game/travel';
import { HORIZON, smoothstep, TUNNEL_FROM, TUNNEL_FULL, warp } from './scene';
import {
  advance,
  makeStar,
  MAX_STARS,
  project,
  starCount,
  trailDepth,
  trailWidth,
  twinkle,
  type Star,
} from './sky';

/** Estrellas fugaces: cada cuánto cruza cada una y en qué momento del ciclo. */
const SHOOTING = [
  { every: 11000, delay: 3000, from: [0.86, 0.32], length: 140 },
  { every: 17000, delay: 9000, from: [0.44, 0.4], length: 100 },
] as const;
const SHOOTING_MS = 900;

/** Estrellas de las capas del salto por cada estrella del cielo en crucero. */
const LAYERS_RATIO = 1.4;

// Una sola vez por carga: no cambian al navegar entre pantallas.
const STARS: Star[] = Array.from({ length: MAX_STARS }, () => makeStar());
/** Con velocidad entran más estrellas (más finas) en el cielo… */
const EXTRA = Array.from({ length: Math.round(MAX_STARS * LAYERS_RATIO) }, () => makeStar());
/** …y, a toda velocidad, las del túnel, bajo el horizonte. */
const TUNNEL = Array.from({ length: Math.round(MAX_STARS * LAYERS_RATIO) }, () =>
  makeStar(Math.random, true),
);

function drawShooting(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  for (const shot of SHOOTING) {
    const t = (time - shot.delay) % shot.every;
    if (time < shot.delay || t > SHOOTING_MS) continue;
    const p = t / SHOOTING_MS;
    // Cruza en diagonal hacia la izquierda, como las estelas del rótulo.
    const angle = (-18 * Math.PI) / 180;
    const x = shot.from[0] * w - p * 0.38 * w * Math.cos(angle);
    const y = shot.from[1] * h - p * 0.38 * w * Math.sin(angle);
    const tailX = x + shot.length * Math.cos(angle);
    const tailY = y + shot.length * Math.sin(angle);
    const gradient = ctx.createLinearGradient(x, y, tailX, tailY);
    gradient.addColorStop(0, `rgb(255 255 255 / ${String(1 - p)})`);
    gradient.addColorStop(1, 'rgb(255 47 185 / 0)');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
  }
}

interface Layer {
  stars: Star[];
  count: number;
  /** Opacidad de la capa (0 = no se pinta). */
  alpha: number;
  /** Las del cielo no bajan del horizonte; las del túnel están debajo. */
  sky: boolean;
}

function drawLayer(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  w: number,
  h: number,
  time: number,
  warpValue: number,
  cx: number,
  cy: number,
  scale: number,
) {
  if (layer.alpha < 0.01) return;
  for (let i = 0; i < layer.count; i++) {
    const star = layer.stars[i];
    if (star === undefined) continue;
    const head = project(star, star.z, cx, cy, scale);
    if (layer.sky && head.y > cy) continue;
    if (head.x < -20 || head.x > w + 20 || head.y < -20 || head.y > h + 20) continue;
    // Más cerca, más grande y más brillante.
    const near = 1 - star.z;
    const base = warpValue > 0.05 ? 0.45 + near * 0.55 : twinkle(star, time);
    ctx.globalAlpha = base * layer.alpha;
    ctx.strokeStyle = star.tint;
    ctx.fillStyle = star.tint;

    const tailZ = star.dot ? star.z : trailDepth(star.z, warpValue, star.trail, star.speed);
    if (tailZ > star.z + 0.002) {
      const tail = project(star, tailZ, cx, cy, scale);
      ctx.lineWidth = trailWidth(star, star.z);
      ctx.beginPath();
      ctx.moveTo(tail.x, layer.sky ? Math.min(tail.y, cy) : Math.max(tail.y, cy));
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(head.x, head.y, star.size * (0.6 + near * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  warpValue: number,
  count: number,
) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h * HORIZON;
  const scale = Math.max(w, h);
  ctx.lineCap = 'round';
  const extra = Math.round(count * LAYERS_RATIO);
  const layers: Layer[] = [
    { stars: STARS, count, alpha: 1, sky: true },
    { stars: EXTRA, count: extra, alpha: smoothstep(0.08, 0.4, warpValue), sky: true },
    {
      stars: TUNNEL,
      count: extra,
      alpha: smoothstep(TUNNEL_FROM, TUNNEL_FULL, warpValue),
      sky: false,
    },
  ];
  for (const layer of layers) drawLayer(ctx, layer, w, h, time, warpValue, cx, cy, scale);
  ctx.globalAlpha = 1;
  if (warpValue < 0.05) drawShooting(ctx, w, h, time);
}

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let count = 0;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      count = starCount(w, h);
    };
    resize();

    if (prefersReducedMotion()) {
      const still = () => {
        resize();
        draw(ctx, w, h, 0, 0, count);
      };
      still();
      window.addEventListener('resize', still);
      return () => {
        window.removeEventListener('resize', still);
      };
    }

    let frame = 0;
    let last: number | null = null;
    const tick = (time: number) => {
      const dt = last === null ? 0 : Math.min(64, time - last);
      last = time;
      const warpValue = warp.get();
      if (warpValue > 0) {
        const extra = Math.round(count * LAYERS_RATIO);
        for (const [stars, n] of [
          [STARS, count],
          [EXTRA, extra],
          [TUNNEL, extra],
        ] as const) {
          for (let i = 0; i < n; i++) {
            const star = stars[i];
            if (star) star.z = advance(star.z, dt, warpValue, star.speed);
          }
        }
      }
      draw(ctx, w, h, time, warpValue, count);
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
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="starfield" aria-hidden="true" />;
}
