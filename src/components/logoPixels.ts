// Píxeles del logo (16 x 16): la esfera de un reloj, sus manecillas y una
// punta de flecha que gira hacia atrás. Compartido por el logo y el favicon.

export type PixelColor = 'face' | 'hands' | 'arrow';

export interface Pixel {
  x: number;
  y: number;
  color: PixelColor;
}

const SIZE = 16;
const CENTER = 8;

function colorAt(x: number, y: number): PixelColor | null {
  // Punta de flecha a la izquierda de la esfera, apuntando hacia arriba (sentido antihorario).
  const arrow = new Set(['1,4', '2,4', '3,4', '0,5', '1,5', '2,5', '3,5', '4,5', '2,6', '2,7']);
  if (arrow.has(`${String(x)},${String(y)}`)) {
    return 'arrow';
  }
  const distance = Math.hypot(x + 0.5 - CENTER, y + 0.5 - CENTER);
  if (distance >= 5.6 && distance <= 6.9) {
    return 'face';
  }
  const minuteHand = x === 7 && y >= 3 && y <= 7;
  const hourHand = y === 7 && x >= 7 && x <= 10;
  return minuteHand || hourHand ? 'hands' : null;
}

export const LOGO_PIXELS: readonly Pixel[] = Array.from({ length: SIZE * SIZE }, (_, i) => {
  const x = i % SIZE;
  const y = Math.floor(i / SIZE);
  const color = colorAt(x, y);
  return color === null ? null : { x, y, color };
}).filter((pixel): pixel is Pixel => pixel !== null);
