// Suelo de neón: cuadrícula en perspectiva que avanza hacia el jugador; en el
// salto acelera y, con velocidad, se retira (roadOpacity).
//
// Se dibuja en un <canvas> en vez de con CSS: una capa de CSS inclinada con
// rotateX la reduce la GPU como una textura, y las líneas horizontales lejanas
// (más finas que un píxel) parpadean al moverse. En el canvas cada línea se
// pinta en su posición real de pantalla, con antialiasing, en cada fotograma.
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../game/travel';
import { roadOpacity, roadPhase, warp } from './scene';

/** Ancho de una celda en el borde inferior, en px. */
const CELL = 56;
/** Separación entre líneas horizontales en el borde inferior, en px. */
const ROW = 28;
/** Hasta dónde se dibuja: 1/HORIZON del alto (el fundido de CSS tapa el resto). */
const HORIZON = 20;

/** Colores de las líneas: salen del tema (--road-1 y --road-2 en index.css), que la época tiñe. */
interface RoadColors {
  vertical: string;
  horizontal: string;
}
const BASE_COLORS: RoadColors = {
  vertical: 'rgb(176 38 255 / 0.8)',
  horizontal: 'rgb(255 47 185 / 0.75)',
};

/** Colores actuales del tema; se leen en cada fotograma para seguir la transición de época. */
function themeColors(style: CSSStyleDeclaration): RoadColors {
  return {
    vertical: style.getPropertyValue('--road-1').trim() || BASE_COLORS.vertical,
    horizontal: style.getPropertyValue('--road-2').trim() || BASE_COLORS.horizontal,
  };
}

/**
 * Proyección sencilla: un punto del suelo a profundidad z (1 = borde inferior)
 * cae en y = h / z, medido desde el horizonte (arriba del canvas), y en
 * x = centro + X / z.
 */
function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  phase: number,
  alpha = 1,
  colors: RoadColors = BASE_COLORS,
) {
  ctx.clearRect(0, 0, w, h);
  // A toda velocidad la autopista se retira y deja paso a las estelas del túnel.
  if (alpha < 0.01) return;
  ctx.globalAlpha = alpha;
  const cx = w / 2;
  const step = ROW / h; // Distancia entre filas en unidades de profundidad.

  ctx.strokeStyle = colors.vertical;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const columns = Math.ceil(cx / (CELL / HORIZON));
  for (let i = -columns; i <= columns; i++) {
    ctx.moveTo(cx + i * CELL, h);
    ctx.lineTo(cx + (i * CELL) / HORIZON, h / HORIZON);
  }
  ctx.stroke();

  ctx.strokeStyle = colors.horizontal;
  for (let k = 0; ; k++) {
    const z = 1 + (k - phase) * step;
    if (z > HORIZON || ROW / (z * z) < 2) break;
    if (z < 1) continue;
    // Las lejanas, más finas y, cuando se juntan a menos de unos px de la
    // siguiente, se desvanecen: así no forman muaré al moverse.
    const gap = ROW / (z * z);
    ctx.globalAlpha = alpha * Math.min(1, Math.max(0, (gap - 2) / 4));
    ctx.lineWidth = Math.max(1, 2 / z);
    const y = h / z;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function NeonRoad() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const style = getComputedStyle(document.documentElement);

    if (prefersReducedMotion()) {
      const redraw = () => {
        resize();
        draw(ctx, w, h, 0, 1, themeColors(style));
      };
      redraw();
      // Un solo fotograma: se repinta al cambiar el tamaño o la época.
      const era = new MutationObserver(redraw);
      era.observe(document.documentElement, { attributeFilter: ['data-era'] });
      window.addEventListener('resize', redraw);
      return () => {
        era.disconnect();
        window.removeEventListener('resize', redraw);
      };
    }

    let frame = 0;
    let phase = 0;
    let last: number | null = null;
    const tick = (time: number) => {
      const warpValue = warp.get();
      phase = roadPhase(phase, last === null ? 0 : Math.min(64, time - last), warpValue);
      last = time;
      draw(ctx, w, h, phase, roadOpacity(warpValue), themeColors(style));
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

  return <canvas ref={ref} className="neon-road" />;
}
