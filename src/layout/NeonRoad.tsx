// Suelo de neón: cuadrícula en perspectiva que avanza hacia el jugador.
//
// Se dibuja en un <canvas> en vez de con CSS: una capa de CSS inclinada con
// rotateX la reduce la GPU como una textura, y las líneas horizontales lejanas
// (más finas que un píxel) parpadean al moverse. En el canvas cada línea se
// pinta en su posición real de pantalla, con antialiasing, en cada fotograma.
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../game/travel';

/** Ancho de una celda en el borde inferior, en px. */
const CELL = 56;
/** Separación entre líneas horizontales en el borde inferior, en px. */
const ROW = 28;
/** Tiempo que tarda la cuadrícula en avanzar una fila. */
const PERIOD_MS = 2400;
/** Hasta dónde se dibuja: 1/HORIZON del alto (el fundido de CSS tapa el resto). */
const HORIZON = 20;

const VERTICAL = 'rgb(176 38 255 / 0.8)';
const HORIZONTAL = 'rgb(255 47 185 / 0.75)';

/**
 * Proyección sencilla: un punto del suelo a profundidad z (1 = borde inferior)
 * cae en y = h / z, medido desde el horizonte (arriba del canvas), y en
 * x = centro + X / z.
 */
function draw(ctx: CanvasRenderingContext2D, w: number, h: number, phase: number) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const step = ROW / h; // Distancia entre filas en unidades de profundidad.

  ctx.strokeStyle = VERTICAL;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const columns = Math.ceil(cx / (CELL / HORIZON));
  for (let i = -columns; i <= columns; i++) {
    ctx.moveTo(cx + i * CELL, h);
    ctx.lineTo(cx + (i * CELL) / HORIZON, h / HORIZON);
  }
  ctx.stroke();

  ctx.strokeStyle = HORIZONTAL;
  for (let k = 0; ; k++) {
    const z = 1 + (k - phase) * step;
    if (z > HORIZON || ROW / (z * z) < 2) break;
    if (z < 1) continue;
    // Las lejanas, más finas y, cuando se juntan a menos de unos px de la
    // siguiente, se desvanecen: así no forman muaré al moverse.
    const gap = ROW / (z * z);
    ctx.globalAlpha = Math.min(1, Math.max(0, (gap - 2) / 4));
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

    if (prefersReducedMotion()) {
      draw(ctx, w, h, 0);
      const redraw = () => {
        resize();
        draw(ctx, w, h, 0);
      };
      window.addEventListener('resize', redraw);
      return () => {
        window.removeEventListener('resize', redraw);
      };
    }

    let frame = 0;
    const tick = (time: number) => {
      draw(ctx, w, h, (time % PERIOD_MS) / PERIOD_MS);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className="neon-road" aria-hidden="true" />;
}
