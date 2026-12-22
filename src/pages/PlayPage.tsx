import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAudio } from '../audio/audioContext';
import { travelScore } from '../audio/carSounds';
import { revealEffect, starStep } from '../audio/effects';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { Arrival } from '../game/Arrival';
import { useGameApi } from '../game/gameContext';
import { Hud } from '../game/Hud';
import { hudProgress, type ClosedQuestion } from '../game/machine';
import { QuestionStage } from '../game/QuestionStage';
import { StarReveal } from '../game/StarReveal';
import { useGameMachine } from '../game/useGameMachine';
import { retireMs } from '../game/reveal';
import { prefersReducedMotion } from '../game/travel';
import type { Reveal } from '../game/types';
import { eraForYear } from '../domain/eras';
import { useEraTheme } from '../layout/era';
import { runWarp, warpDuration } from '../layout/scene';

/** Una línea de texto del alto de la real (y su ancho, en line), con su bloque dentro. */
function SkeletonLine({ line, block }: { line: string; block: string }) {
  return (
    <div className={`flex items-center justify-center ${line}`}>
      <SkeletonBlock className={block} />
    </div>
  );
}

/**
 * Con la forma de la pregunta (Hud y QuestionStage), para que nada salte al
 * llegar: el HUD, la tarjeta del enunciado, "Empieza en" y el dock abajo.
 */
function QuestionSkeleton() {
  return (
    <LoadingStatus className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-center gap-5 sm:gap-8 lg:mx-auto lg:w-full lg:max-w-2xl lg:justify-between">
        <SkeletonLine line="h-[1.875rem] sm:h-9" block="h-full w-[4.5rem] sm:w-[5.25rem]" />
        <div className="flex gap-2">
          <span className="hud-mark" />
          <span className="hud-mark" />
          <span className="hud-mark" />
        </div>
        <SkeletonLine line="h-5 sm:h-6" block="h-full w-10 sm:w-12" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center pt-4 pb-4">
        <div className="stage-card flex w-full max-w-2xl flex-col items-center">
          {/* Una línea: si el enunciado es más largo, la tarjeta crece hacia abajo sin mover nada. */}
          <SkeletonLine line="h-[1.875rem] w-full sm:h-[2.8125rem]" block="h-6 w-3/4 sm:h-9" />
        </div>
        <SkeletonLine line="mt-3 h-6 w-full sm:h-7" block="h-4 w-24 sm:h-5" />
      </div>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
        {/* El hueco de los avisos del campo. */}
        <div className="min-h-10" />
        <div className="flex items-center gap-2">
          <span className="border-line size-12 shrink-0 rounded-full border-[3px]" />
          <SkeletonBlock className="h-[3.25rem] min-w-0 flex-1" />
          <SkeletonBlock className="h-12 w-[5.5rem]" />
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-line/60 h-1.5 flex-1 rounded-full" />
          <SkeletonLine line="h-7" block="h-5 w-28" />
        </div>
      </div>
    </LoadingStatus>
  );
}

interface StageProps {
  /** HUD de la pregunta en curso; sin él (cargando), solo el contenido. */
  hud: { current: number; revealing: number | null; rollMs?: number } | null;
  challengeYear: number;
  closed: readonly ClosedQuestion[];
  children: ReactNode;
}

/**
 * Escenario de /jugar: fijo a la parte visible (también con el teclado abierto).
 * Safari en iOS desplaza la vista al abrir el teclado; el escenario la sigue
 * con --app-top para que el dock quede justo encima del teclado.
 */
function Stage({ hud, challengeYear, closed, children }: StageProps) {
  return (
    <section className="fixed inset-x-0 top-[var(--app-top,0px)] flex h-[var(--app-h,100dvh)] flex-col px-4 pt-3 pb-4 sm:px-6 sm:pb-6">
      <title>Jugar · Back to Nostalgia</title>
      <h1 className="sr-only">Jugar</h1>
      {hud !== null && <Hud challengeYear={challengeYear} closed={closed} {...hud} />}
      {children}
    </section>
  );
}

/** Sonido de cierre al acabarse el tiempo, una vez por pregunta (no al recargar). */
function useCloseSound(position: number | null) {
  const { playEffect } = useAudio();
  const played = useRef<number | null>(null);
  useEffect(() => {
    if (position === null || position === played.current) return;
    played.current = position;
    playEffect('close');
  }, [position, playEffect]);
}

/** Vibración con el temblor del destello (spec scene-car). */
const VIBRATION = [70, 40, 140];

/** Vibra solo si el dispositivo lo admite; si el navegador se niega, no pasa nada. */
function vibrate() {
  if (typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(VIBRATION);
  } catch {
    // Sin vibración, el salto sigue igual.
  }
}

/** En los errores del reto, reintentar o salir: la cabecera no tiene botón de inicio en /jugar. */
function ErrorActions({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button onClick={onRetry}>Reintentar</Button>
      <ButtonLink to="/" variant="secondary">
        Volver al inicio
      </ButtonLink>
    </div>
  );
}

export function PlayPage() {
  const auth = useAuth();
  const api = useGameApi();
  // Solo el botón "Jugar" de la portada arranca el reloj (spec daily-challenge).
  const autostart = (useLocation().state as { autostart?: boolean } | null)?.autostart === true;
  const newVisitor = auth.status === 'ready' && auth.player === null;
  const { view, offset, challengeDate, closed, actions } = useGameMachine(
    api,
    auth.status === 'ready' && auth.player !== null,
    autostart,
  );
  // La identidad anónima se crea al pulsar "Jugar" en la portada (spec
  // player-account). Si falla, auth.status pasa a 'error' y se muestra abajo.
  const { ensurePlayer } = auth;
  useEffect(() => {
    if (newVisitor && autostart) {
      ensurePlayer().catch(() => undefined);
    }
  }, [newVisitor, autostart, ensurePlayer]);
  const navigate = useNavigate();
  const challengeYear = Number((challengeDate ?? new Date().toISOString()).slice(0, 4));
  const stage = { challengeYear, closed };
  const { playEffect, playCar, settings } = useAudio();
  useCloseSound(view.phase === 'reveal' && !view.resumed ? view.revealed.position : null);

  // Salto al pulsar "Viajar" (design.md, decisión 6): no es una fase del
  // reducer. Primero las estrellas de las respuestas se retiran de una en una;
  // después, el salto (con su sonido), mientras el año del HUD descuenta la
  // pregunta; al terminar empieza la siguiente (su lectura no se come el salto)
  // o la llegada.
  const [jumpFrom, setJumpFrom] = useState<number | null>(null);
  // La época de destino tiñe el escenario al empezar la frenada del último
  // salto (o al llegar, si no hubo salto) y se queda para /resultados.
  const [braking, setBraking] = useState(false);
  const destination = hudProgress(challengeYear, closed, null).year;
  useEraTheme(braking || view.phase === 'travel' ? eraForYear(destination) : null, true);
  const [warping, setWarping] = useState<{ from: number; ms: number } | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const { start, travel } = actions;
  const jump = (position: number, isLast: boolean, reveal: Reveal) => {
    setJumpFrom(position);
    const next = () => {
      // Si se ha ido de /jugar durante el salto, no se arranca el reloj de otra pregunta.
      if (!mounted.current) return;
      if (isLast) travel();
      else void start(position + 1);
    };
    // Sin respuestas no hay viaje: ni retirada, ni salto ni su sonido.
    if (reveal.answers.length === 0) {
      next();
      return;
    }
    const warpNow = () => {
      if (!mounted.current) return;
      setWarping({ from: position, ms: warpDuration(reveal.points) });
      playCar(travelScore(reveal.points, prefersReducedMotion()));
      const onBrake = isLast
        ? () => {
            if (mounted.current) setBraking(true);
          }
        : undefined;
      // La vibración va con el interruptor "Sonido": quien juega en silencio no la nota.
      const onImpact = settings.effects ? vibrate : undefined;
      void runWarp(reveal.points, { onBrake, onImpact }).then(next);
    };
    // Con movimiento reducido no hay retirada (ni salto): todo pasa al momento.
    if (prefersReducedMotion()) warpNow();
    else window.setTimeout(warpNow, retireMs(reveal.answers.length));
  };

  if (auth.status === 'error') {
    return (
      <Page title="Jugar">
        <p role="alert" className="text-danger">
          {auth.error}
        </p>
        <ErrorActions onRetry={auth.retry} />
      </Page>
    );
  }

  // Sin nada que jugar (o sin pulsar "Jugar"), la portada dice qué hacer.
  if (
    (newVisitor && !autostart) ||
    (view.phase === 'ready' && !autostart) ||
    view.phase === 'done' ||
    view.phase === 'unavailable'
  ) {
    return <Navigate to="/" replace />;
  }

  switch (view.phase) {
    case 'loading':
    case 'ready': // con autostart: la pregunta 1 ya se está pidiendo
    case 'starting':
      return (
        <Stage
          {...stage}
          hud={view.phase === 'starting' ? { current: view.position, revealing: null } : null}
        >
          {view.phase === 'starting' && view.position > 1 ? (
            // Tras un salto, el escenario sigue en crucero sin skeleton.
            <LoadingStatus>
              <div />
            </LoadingStatus>
          ) : (
            <QuestionSkeleton />
          )}
        </Stage>
      );

    case 'travel': {
      // Sin el relleno del escenario: el año queda donde lo pinta /resultados (ArrivalStage).
      const arrived = { year: destination, yearsBack: challengeYear - destination };
      return (
        <section>
          <title>Jugar · Back to Nostalgia</title>
          <h1 className="sr-only">Jugar</h1>
          <Arrival
            {...arrived}
            // Con la fecha del reto jugado, para que Resultados no consulte el día nuevo,
            // y con el año, para que lo enseñe sin esperar a los datos.
            onDone={() =>
              void navigate('/resultados', {
                state: { ...arrived, ...(challengeDate !== null && { date: challengeDate }) },
              })
            }
          />
        </section>
      );
    }

    case 'error':
      return (
        <Page title="Jugar">
          <p role="alert" className="text-danger">
            {view.message}
          </p>
          <ErrorActions onRetry={actions.retry} />
        </Page>
      );

    case 'question':
      return (
        <Stage {...stage} hud={{ current: view.question.position, revealing: null }}>
          <QuestionStage question={view.question} offset={offset} actions={actions} />
        </Stage>
      );

    case 'reveal': {
      const travels = view.revealed.reveal.answers.length > 0;
      return (
        <Stage
          {...stage}
          hud={{
            current: view.revealed.position,
            // El año y los puntos ruedan durante el salto, no durante la retirada.
            revealing: warping?.from === view.revealed.position ? null : view.revealed.position,
            ...(warping && { rollMs: warping.ms }),
          }}
        >
          <StarReveal
            key={view.revealed.position}
            position={view.revealed.position}
            prompt={view.revealed.prompt}
            reveal={view.revealed.reveal}
            resumed={view.resumed}
            leaving={jumpFrom === view.revealed.position}
            onBest={(tier) => {
              playEffect(revealEffect(tier));
            }}
            onStar={(index) => {
              playEffect('star', starStep(index));
            }}
          >
            <Button
              className="w-full"
              onClick={() => {
                jump(view.revealed.position, view.isLast, view.revealed.reveal);
              }}
            >
              {travels ? 'Viajar' : view.isLast ? 'Ver resultados' : 'Siguiente tema'}
            </Button>
          </StarReveal>
        </Stage>
      );
    }
  }
}
