import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAudio } from '../audio/audioContext';
import { revealEffect } from '../audio/effects';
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
import { runWarp, warpDuration } from '../layout/scene';

function QuestionSkeleton() {
  return (
    <LoadingStatus>
      <div className="flex flex-1 items-start justify-center pt-4">
        <div className="stage-card flex w-full max-w-2xl flex-col items-center gap-4">
          <SkeletonBlock className="h-10 w-3/4" />
          <SkeletonBlock className="h-7 w-48" />
        </div>
      </div>
      <SkeletonBlock className="mx-auto h-12 w-full max-w-2xl" />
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

/** Escenario de /jugar: ocupa la pantalla visible (también con el teclado abierto). */
function Stage({ hud, challengeYear, closed, children }: StageProps) {
  return (
    <section className="flex h-[var(--app-h,100dvh)] flex-col px-4 pt-3 pb-4 sm:px-6 sm:pb-6">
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
  const { playEffect } = useAudio();
  useCloseSound(view.phase === 'reveal' && !view.resumed ? view.revealed.position : null);

  // Salto al pulsar "Viajar" (design.md, decisión 6): no es una fase del
  // reducer. Primero las estrellas de las respuestas se retiran de una en una;
  // después, el salto (con su sonido), mientras el año del HUD descuenta la
  // pregunta; al terminar empieza la siguiente (su lectura no se come el salto)
  // o la llegada.
  const [jumpFrom, setJumpFrom] = useState<number | null>(null);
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
      playEffect('travel');
      void runWarp(reveal.points).then(next);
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
      const arrival = hudProgress(challengeYear, closed, null);
      return (
        <Stage {...stage} hud={null}>
          <Arrival
            year={arrival.year}
            yearsBack={challengeYear - arrival.year}
            // Con la fecha del reto jugado, para que Resultados no consulte el día nuevo.
            onDone={() =>
              void navigate(
                '/resultados',
                challengeDate === null ? undefined : { state: { date: challengeDate } },
              )
            }
          />
        </Stage>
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
          >
            <Button
              className="w-full"
              onClick={() => {
                jump(view.revealed.position, view.isLast, view.revealed.reveal);
              }}
            >
              {travels ? 'Viajar' : view.isLast ? 'Ver resultados' : 'Siguiente pregunta'}
            </Button>
          </StarReveal>
        </Stage>
      );
    }
  }
}
