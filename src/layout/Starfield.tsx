// Estrellas que titilan, cada una a su ritmo, y alguna estrella fugaz de vez en
// cuando. Solo opacidad y transform (las mueve la GPU). Con movimiento reducido
// se quedan quietas (index.css).

const STAR_COUNT = 46;
/** Tonos del rótulo: blanco, rosa pálido, lila y azul del portal. */
const TINTS = ['#ffffff', '#ffd9f4', '#e6d4ff', '#cfeaff'];

interface Star {
  x: number;
  y: number;
  size: number;
  tint: string;
  duration: number;
  delay: number;
  bright: boolean;
}

function makeStars(count: number): Star[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * 100,
    // Más densas arriba y siempre por encima de la carretera (36vh inferiores).
    y: Math.random() ** 1.4 * 58,
    size: 1 + Math.random() * 1.6,
    tint: TINTS[Math.floor(Math.random() * TINTS.length)] ?? '#ffffff',
    duration: 2.5 + Math.random() * 4,
    delay: -Math.random() * 6,
    bright: Math.random() < 0.15,
  }));
}

// Una sola vez por carga: no cambian al navegar entre pantallas.
const STARS = makeStars(STAR_COUNT);

export function Starfield() {
  return (
    <div className="starfield" aria-hidden="true">
      {STARS.map((star, index) => (
        <span
          key={index}
          className={star.bright ? 'star star-bright' : 'star'}
          style={{
            left: `${String(star.x)}%`,
            top: `${String(star.y)}%`,
            width: star.size,
            height: star.size,
            color: star.tint,
            animationDuration: `${String(star.duration)}s`,
            animationDelay: `${String(star.delay)}s`,
          }}
        />
      ))}
      <span className="shooting-star" />
      <span className="shooting-star shooting-star-late" />
    </div>
  );
}
