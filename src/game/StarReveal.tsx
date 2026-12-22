// Revelado de una pregunta como cielo de estrellas (spec game-stage): cada
// respuesta se enciende como una estrella con su texto (el nivel lo dicen el
// color y el tamaño), solo en el cielo, sobre la autopista, de menos a más rara y con una pausa antes de la mejor; después, el titular con
// el mejor nivel, los puntos, la Reliquia y la acción. Pulsar la pantalla,
// Enter o Espacio lo completa al momento. Al recargar, o con movimiento
// reducido, sale todo encendido. La capa animada es decorativa: el lector de
// pantalla tiene la lista y el titular desde el principio. Al pulsar
// "Viajar" (leaving), las estrellas se retiran de una en una, en el orden en
// que se encendieron, antes de que empiece el salto.
import { motion } from 'motion/react';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { TIER_INFO, type Tier } from '../domain/tiers';
import { HORIZON } from '../layout/scene';
import { bestTier } from './machine';
import { RETIRE_STAR_MS, retireStep, revealSchedule, starLayout, type StarSpot } from './reveal';
import { prefersReducedMotion } from './travel';
import type { Reveal } from './types';

const LIT = { opacity: 1, scale: 1 };
const DARK = { opacity: 0, scale: 0.3 };
const ARRIVE = [0.16, 1, 0.3, 1] as const;
/** Hueco entre el centro de la estrella más baja y el horizonte: media estrella con su texto. */
const STAR_CLEARANCE = 28;

/** Margen mínimo entre el texto de una estrella y el borde de la pantalla. */
const EDGE_MARGIN = 8;

/**
 * Encaja el cielo de respuestas en la pantalla:
 * - sky: parte (0-1) de la capa que queda por encima del horizonte de la
 *   autopista; las estrellas se reparten solo ahí.
 * - shifts: cuánto se desplaza en horizontal el texto de cada estrella para no
 *   salirse por los lados (el punto se queda donde está).
 */
function useSkyFit(
  ref: RefObject<HTMLDivElement | null>,
  spots: readonly StarSpot[],
): { sky: number; shifts: number[] } {
  const [fit, setFit] = useState<{ sky: number; shifts: number[] }>({ sky: 1, shifts: [] });
  useLayoutEffect(() => {
    const measure = () => {
      const layer = ref.current;
      const rect = layer?.getBoundingClientRect();
      if (!layer || !rect || rect.height <= 0) return;
      const room = window.innerHeight * HORIZON - rect.top - STAR_CLEARANCE;
      // offsetWidth no cuenta la escala de la animación: se mide aunque esté apagada.
      const labels = [...layer.querySelectorAll<HTMLElement>('[data-star-label]')];
      const shifts = spots.map((spot, i) => {
        const half = (labels[i]?.offsetWidth ?? 0) / 2;
        const center = rect.left + (spot.x / 100) * rect.width;
        const left = EDGE_MARGIN - (center - half);
        const right = window.innerWidth - EDGE_MARGIN - (center + half);
        return left > 0 ? left : Math.min(0, right);
      });
      // ponytail: en pantallas muy bajas no cabe; se queda en un tercio de la capa.
      setFit({ sky: Math.min(1, Math.max(0.33, room / rect.height)), shifts });
    };
    measure();
    // Al cargar la fuente cambia el ancho de los textos.
    void document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
    };
  }, [ref, spots]);
  return fit;
}

interface StarRevealProps {
  position: number;
  prompt: string;
  reveal: Reveal;
  /** Al volver con la pregunta ya cerrada: todo encendido y sin sonido. */
  resumed: boolean;
  /** Se enciende la mejor estrella (para su sonido). */
  onBest?: (tier: Tier) => void;
  /** Se enciende a su tiempo la estrella normal número index (para su destello). */
  onStar?: (index: number) => void;
  /** Salto en curso: las estrellas se van y la acción desaparece. */
  leaving?: boolean;
  /** La acción del titular ("Viajar"). */
  children: ReactNode;
}

/** Retirada antes del salto: la estrella se encoge y se apaga. */
const RETIRED = { opacity: 0, scale: 0.2 };

export function StarReveal({
  position,
  prompt,
  reveal,
  resumed,
  onBest,
  onStar,
  leaving = false,
  children,
}: StarRevealProps) {
  const { stars, headlineAt } = useMemo(() => revealSchedule(reveal.answers), [reveal]);
  const skyRef = useRef<HTMLDivElement>(null);
  const [spots] = useState(() =>
    starLayout(stars.length, position * 7919 + stars.length, window.innerWidth < 640 ? 3 : 6),
  );
  const { sky, shifts } = useSkyFit(skyRef, spots);
  // Tiempo transcurrido de la secuencia; Infinity = todo encendido.
  const [elapsed, setElapsed] = useState(() => (resumed || prefersReducedMotion() ? Infinity : 0));
  const done = elapsed >= headlineAt;
  const best = bestTier(reveal);
  const bestAt = stars.at(-1)?.at ?? 0;

  // Un temporizador por estrella y otro para el titular.
  const animated = useRef(elapsed !== Infinity);
  useEffect(() => {
    if (!animated.current) return;
    const ids = [...stars.map((s) => s.at), headlineAt].map((t) =>
      window.setTimeout(() => {
        setElapsed((e) => Math.max(e, t));
      }, t),
    );
    return () => {
      ids.forEach((id) => {
        window.clearTimeout(id);
      });
    };
  }, [stars, headlineAt]);

  // Un destello por estrella normal encendida a su tiempo: no al completarlo
  // de golpe (Enter, Espacio, un toque), al recargar ni con movimiento reducido.
  // Antes que el de la mejor: si se encienden juntas, suenan en orden.
  const twinkled = useRef(0);
  useEffect(() => {
    if (!animated.current || elapsed === Infinity) return;
    const lit = stars.filter((star) => !star.best && star.at <= elapsed).length;
    for (let i = twinkled.current; i < lit; i++) onStar?.(i);
    twinkled.current = Math.max(twinkled.current, lit);
  }, [elapsed, stars, onStar]);

  // El sonido de la mejor rareza, una vez, al encenderse (no al recargar).
  const sounded = useRef(false);
  useEffect(() => {
    if (resumed || sounded.current || best === null || elapsed < bestAt) return;
    sounded.current = true;
    onBest?.(best);
  }, [resumed, best, elapsed, bestAt, onBest]);

  // Enter o Espacio completan el revelado.
  useEffect(() => {
    if (done) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      setElapsed(Infinity);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [done]);

  const years = reveal.points === 1 ? 'año' : 'años';
  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      onClick={
        done
          ? undefined
          : () => {
              setElapsed(Infinity);
            }
      }
    >
      {/* Mismo layoutId que el enunciado de la pregunta: sube desde la tarjeta. */}
      <motion.p
        layoutId={`prompt-${String(position)}`}
        className="text-muted mt-2 text-center text-xl"
        initial={false}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: 0.2, layout: { duration: 0.4, ease: ARRIVE } }}
      >
        {prompt}
      </motion.p>

      <ul aria-label="Tus respuestas" className="sr-only">
        {reveal.answers.map((answer) => (
          <li key={answer.label}>
            {answer.label}: {TIER_INFO[answer.tier].label}, {answer.points}{' '}
            {answer.points === 1 ? 'punto' : 'puntos'}
          </li>
        ))}
      </ul>

      <div
        ref={skyRef}
        className="relative mx-auto my-4 min-h-0 w-full max-w-4xl flex-1"
        aria-hidden="true"
      >
        {stars.map((cue, i) => {
          const spot = spots[i];
          if (spot === undefined) return null;
          return (
            <motion.div
              key={cue.answer.label}
              data-tier={cue.answer.tier}
              data-lit={elapsed >= cue.at || undefined}
              className="reveal-star"
              style={{ left: `${String(spot.x)}%`, top: `${String(spot.y * sky)}%` }}
              initial={false}
              animate={leaving ? RETIRED : elapsed >= cue.at ? LIT : DARK}
              transition={
                leaving
                  ? {
                      duration: RETIRE_STAR_MS / 1000,
                      delay: (i * retireStep(stars.length)) / 1000,
                      ease: 'easeIn',
                    }
                  : { duration: cue.best ? 0.7 : 0.45, ease: ARRIVE }
              }
            >
              <span className="reveal-star-dot" />
              <span
                data-star-label
                className="font-body text-ink text-[0.9375rem] leading-none whitespace-nowrap sm:text-lg"
                style={{ translate: `${String(shifts[i] ?? 0)}px 0` }}
              >
                {cue.answer.label}
              </span>
            </motion.div>
          );
        })}
      </div>

      <motion.div
        className="flex flex-col items-center gap-2 text-center"
        initial={false}
        animate={done && !leaving ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        transition={{ duration: 0.5, ease: ARRIVE }}
      >
        {/* El nivel y los puntos solo para el lector de pantalla: en pantalla los
            cuentan las estrellas y el HUD al saltar. */}
        <h2 className="sr-only">{best === null ? 'No has viajado' : TIER_INFO[best].label}</h2>
        <p className="sr-only" aria-label={`Total del tema: ${String(reveal.points)} puntos`}>
          {reveal.points === 0
            ? '0 puntos'
            : `+${String(reveal.points)} ${reveal.points === 1 ? 'punto' : 'puntos'} · ${String(reveal.points)} ${years} atrás`}
        </p>
        {reveal.found_reliquia ? (
          <p className="font-display text-tier-reliquia neon-text text-base font-extrabold uppercase italic">
            ¡Encontraste la Reliquia!
          </p>
        ) : (
          <p className="text-muted text-xl">
            La Reliquia era <strong className="text-tier-reliquia">{reveal.reliquia}</strong>
          </p>
        )}
        <div className="mt-2 min-h-12 w-full max-w-2xl">{done && !leaving && children}</div>
      </motion.div>
    </div>
  );
}
