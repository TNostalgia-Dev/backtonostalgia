// Pantalla final (spec time-travel-results): el escenario de la llegada con el
// tema de la época de destino. La primera pantalla, a todo el alto, deja el año
// donde lo dejó la llegada (ArrivalStage) y monta a su alrededor la época, el
// aviso del límite, "Compartir" y la cuenta atrás; al hacer scroll, el hecho
// del año y la lista de la partida, en cristal.
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useAuth } from '../auth/authContext';
import { Navigate, useLocation } from 'react-router';
import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { eraForYear, eraName } from '../domain/eras';
import { shareText } from '../domain/shareText';
import { TIER_INFO, type Tier } from '../domain/tiers';
import { MIN_YEAR, travelInTime } from '../domain/yearTravel';
import { ArrivalStage, SETTLE_MOVE_MS } from '../game/ArrivalStage';
import { serverOffset } from '../game/clock';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import { NextChallenge } from '../game/NextChallenge';
import { ShareButton } from '../game/ShareButton';
import { prefersReducedMotion } from '../game/travel';
import type { DayResults } from '../game/types';
import { YearFact } from '../game/YearFact';
import { useEraTheme } from '../layout/era';

type Loaded =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; results: DayResults | null; nextChallengeAt: number; offset: number };

/** Lo que trae la llegada en la navegación (design.md de resultados-vivos, decisión 3). */
interface Arrived {
  year: number;
  yearsBack: number;
}

/** El punto de color de cada rareza: el mismo de las estrellas del revelado. */
const TIER_DOT: Record<Tier, string> = {
  siempre: 'bg-tier-siempre',
  ayer: 'bg-tier-ayer',
  retro: 'bg-tier-retro',
  vintage: 'bg-tier-vintage',
  reliquia: 'bg-tier-reliquia',
};

/** Tras la llegada, lo que el año espera en el centro (con los datos ya aquí) antes de subir. */
export const SETTLE_DELAY_MS = 300;

/** Lo de alrededor del año entra cuando llegan los datos (si se viene de la llegada). */
const FADE_IN = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.4 } };

const plural = (n: number, one: string, many: string) => `${String(n)} ${n === 1 ? one : many}`;

function GameList({ results, points }: { results: DayResults; points: number }) {
  return (
    <section
      id="tu-partida"
      aria-labelledby="tu-partida-titulo"
      className="stage-card scroll-mt-16"
    >
      <h2
        id="tu-partida-titulo"
        className="font-display flex justify-between gap-3 text-xl font-extrabold tracking-wide uppercase italic"
      >
        <span>Tu partida</span>{' '}
        <span className="text-accent-2 tabular-nums">{plural(points, 'punto', 'puntos')}</span>
      </h2>
      <ol className="mt-4 flex flex-col gap-5" aria-label="Desglose por pregunta">
        {results.questions.map((question) => (
          <li key={question.position} className="border-line/60 flex flex-col gap-2 border-t pt-4">
            <p className="flex justify-between gap-3 text-xl">
              <span>
                {question.position}. {question.prompt}
              </span>
              <strong className="text-accent-2 tabular-nums">+{question.points}</strong>
            </p>
            {question.answers.length === 0 ? (
              <p className="text-muted">Sin respuestas · La Reliquia era {question.reliquia}</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {question.answers.map((answer) => (
                  <li key={answer.label} className="flex items-center gap-3 text-lg">
                    <span
                      aria-hidden="true"
                      className={`size-2.5 shrink-0 rounded-full ${TIER_DOT[answer.tier]}`}
                    />
                    <span className="min-w-0 flex-1">
                      {answer.label}{' '}
                      <span className="text-muted">
                        {TIER_INFO[answer.tier].label} · +{answer.points}
                      </span>
                    </span>
                    <span
                      className="text-muted tabular-nums"
                      title="Jugadores que cerraron esta pregunta y dieron esta respuesta"
                    >
                      {answer.percent} %
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      <p className="text-muted mt-5 text-lg">
        % de jugadores que dieron la misma respuesta.
        {results.provisional && ' Son provisionales: el día sigue abierto.'}
      </p>
    </section>
  );
}

interface FinalScreenProps {
  arrived: Arrived | null;
  data: { results: DayResults; nextChallengeAt: number; offset: number } | null;
}

/**
 * La misma pantalla con y sin datos: si se viene de la llegada, el año sale al
 * momento (de la navegación), en el centro como en la llegada. Al llegar los
 * datos, que mandan, el año sube y después entran el hecho y lo demás. Sin
 * hecho, el año se queda en el centro. Al abrirla directamente sale ya montada.
 */
function FinalScreen({ arrived, data }: FinalScreenProps) {
  const results = data?.results ?? null;
  const points = results?.total_points ?? 0;
  const travel =
    results === null ? null : travelInTime(Number(results.challenge_date.slice(0, 4)), points);
  const year = travel?.year ?? arrived?.year ?? 0;
  const yearsBack = travel?.yearsBack ?? arrived?.yearsBack ?? 0;
  const era = eraForYear(year);
  // Tras la llegada sigue la transición que empezó en /jugar, sin cortarla.
  useEraTheme(era, arrived !== null);
  const fade = arrived === null ? {} : FADE_IN;
  const fact = results?.fact ?? null;
  // Directamente: ya montada (los datos están desde el principio).
  const [settled, setSettled] = useState(arrived === null && fact !== null);
  const [revealed, setRevealed] = useState(arrived === null);
  // Sin hecho no hay que subir el año: lo demás entra en cuanto llegan los datos.
  const shown = revealed || (results !== null && fact === null);
  useEffect(() => {
    if (results === null || shown) return;
    const reduced = prefersReducedMotion();
    const settle = window.setTimeout(
      () => {
        setSettled(true);
      },
      reduced ? 0 : SETTLE_DELAY_MS,
    );
    const show = window.setTimeout(
      () => {
        setRevealed(true);
      },
      reduced ? 0 : SETTLE_DELAY_MS + SETTLE_MOVE_MS,
    );
    return () => {
      window.clearTimeout(settle);
      window.clearTimeout(show);
    };
  }, [results, fact, shown]);
  const publicUrl = import.meta.env.VITE_PUBLIC_URL;
  const share =
    results === null
      ? ''
      : shareText({
          number: results.number,
          challengeYear: Number(results.challenge_date.slice(0, 4)),
          totalPoints: points,
          questions: results.questions.map((question) =>
            question.answers.map((answer) => answer.tier),
          ),
          url: publicUrl === undefined || publicUrl === '' ? window.location.origin : publicUrl,
        });

  return (
    <section>
      <title>Resultados · Back to Nostalgia</title>
      <h1 className="sr-only">
        {results?.number == null ? 'Tu viaje' : `Reto #${String(results.number)}`}
      </h1>
      <ArrivalStage
        year={year}
        yearsBack={yearsBack}
        above={
          // Tras la llegada entra con un fundido, como lo de debajo: la llegada no lo tenía.
          <motion.p
            className="font-display text-muted text-sm font-semibold tracking-widest uppercase"
            {...fade}
          >
            {eraName(era)}
          </motion.p>
        }
        settled={settled}
        middle={
          shown &&
          fact !== null && (
            <motion.div
              className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col justify-center pt-5"
              {...fade}
            >
              <YearFact fact={fact} />
            </motion.div>
          )
        }
        below={
          shown &&
          data !== null &&
          travel !== null && (
            <motion.div className="flex flex-1 flex-col items-center gap-5" {...fade}>
              {travel.reachedLimit && (
                <p className="border-accent-2 text-accent-2 bg-accent-2/10 max-w-md rounded-sm border px-3 py-1 text-xl">
                  ¡Has llegado al límite del viaje! Por ahora no se puede ir más atrás de {MIN_YEAR}
                  .
                </p>
              )}
              <ShareButton text={share} />
              <NextChallenge at={data.nextChallengeAt} offset={data.offset} />
              {/* Como "Cómo se juega" en la portada. */}
              <a
                href="#tu-partida"
                className="text-muted hover:text-ink mt-auto mb-2 text-lg transition-colors"
              >
                Tu partida <span aria-hidden="true">↓</span>
              </a>
            </motion.div>
          )
        }
      />
      {results !== null && shown && (
        <motion.div className="mx-auto w-full max-w-2xl px-4 sm:px-6" {...fade}>
          <GameList results={results} points={points} />
        </motion.div>
      )}
    </section>
  );
}

/** Con la forma de la primera pantalla (spec page-title, "Resultados mientras cargan"). */
function ResultsSkeleton() {
  return (
    <LoadingStatus>
      {/* Como la pantalla ya montada (ArrivalStage asentada): el año arriba y el hecho en medio. */}
      <div className="flex h-[var(--app-h,100svh)] flex-col items-center px-4 pb-2 sm:px-6">
        <div className="flex flex-col items-center gap-4 pt-16 sm:pt-20">
          <SkeletonBlock className="h-4 w-32" />
          <SkeletonBlock className="h-[4.5rem] w-56 sm:h-32 sm:w-96" />
          <SkeletonBlock className="h-7 w-64 max-w-full" />
        </div>
        <SkeletonBlock className="mt-5 min-h-0 w-full max-w-2xl flex-1" />
        <div className="flex flex-col items-center gap-5 pt-5">
          <SkeletonBlock className="h-11 w-36" />
          <SkeletonBlock className="h-7 w-72 max-w-full" />
        </div>
      </div>
    </LoadingStatus>
  );
}

export function ResultsPage() {
  const auth = useAuth();
  const api = useGameApi();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Tras el viaje llega la fecha del reto jugado: en la gracia de las 09:00 es
  // la de ayer, y sin ella se consultaría ya el día nuevo.
  const state: unknown = useLocation().state;
  const date =
    typeof state === 'object' && state !== null && 'date' in state && typeof state.date === 'string'
      ? state.date
      : undefined;
  const arrived: Arrived | null =
    typeof state === 'object' &&
    state !== null &&
    'year' in state &&
    'yearsBack' in state &&
    typeof state.year === 'number' &&
    typeof state.yearsBack === 'number'
      ? { year: state.year, yearsBack: state.yearsBack }
      : null;

  // Sin identidad en este navegador no hay resultados: la portada dice qué hacer.
  const newVisitor = auth.status === 'ready' && auth.player === null;

  useEffect(() => {
    if (auth.status !== 'ready' || newVisitor) return;
    let active = true;
    Promise.all([api.getDayResults(date), api.getToday()]).then(
      ([results, today]) => {
        if (!active) return;
        setLoaded({
          status: 'ready',
          results,
          nextChallengeAt: Date.parse(today.next_challenge_at),
          offset: serverOffset(today.server_now),
        });
      },
      (reason: unknown) => {
        if (!active) return;
        setLoaded({
          status: 'error',
          message:
            reason instanceof GameFailure
              ? reason.message
              : 'No se han podido cargar tus resultados.',
        });
      },
    );
    return () => {
      active = false;
    };
  }, [api, auth.status, newVisitor, attempt, date]);

  if (newVisitor) {
    return <Navigate to="/" replace />;
  }

  if (loaded.status === 'loading') {
    // Tras la llegada, el año ya está: la pantalla se monta a su alrededor.
    if (arrived !== null) return <FinalScreen arrived={arrived} data={null} />;
    return (
      <Page title="Resultados" hideTitle>
        <ResultsSkeleton />
      </Page>
    );
  }

  if (loaded.status === 'error') {
    return (
      <Page title="Resultados">
        <p role="alert" className="text-danger">
          {loaded.message}
        </p>
        <Button
          className="self-start"
          onClick={() => {
            setLoaded({ status: 'loading' });
            setAttempt((n) => n + 1);
          }}
        >
          Reintentar
        </Button>
      </Page>
    );
  }

  const { results } = loaded;
  // Sin el reto completado no hay viaje que enseñar: la portada dice qué hacer.
  if (results?.completed_at == null) {
    return <Navigate to="/" replace />;
  }

  return <FinalScreen arrived={arrived} data={{ ...loaded, results }} />;
}
