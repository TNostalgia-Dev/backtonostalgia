import { useEffect, useRef } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAudio } from '../audio/audioContext';
import { revealEffect } from '../audio/effects';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { AnswerInput } from '../game/AnswerInput';
import { secondsLeft, useServerNow } from '../game/clock';
import { Countdown } from '../game/Countdown';
import { useGameApi } from '../game/gameContext';
import { QUESTIONS_PER_DAY, type ActiveQuestion } from '../game/machine';
import { QuestionReveal } from '../game/QuestionReveal';
import type { Reveal } from '../game/types';
import { tierPoints, type Tier } from '../domain/tiers';
import { TravelAnimation } from '../game/TravelAnimation';
import { useGameMachine, type GameActions } from '../game/useGameMachine';

interface QuestionScreenProps {
  question: ActiveQuestion;
  offset: number;
  actions: GameActions;
}

function QuestionScreen({ question, offset, actions }: QuestionScreenProps) {
  const now = useServerNow(offset);
  const reading = now < question.readingEndsAt;
  const timeUp = now >= question.endsAt;
  const { finish } = actions;
  const { playEffect } = useAudio();
  const seconds = secondsLeft(reading ? question.readingEndsAt : question.endsAt, now);

  // Fin del tiempo: se cierra la pregunta (el servidor ya no acepta respuestas).
  useEffect(() => {
    if (timeUp) void finish();
  }, [timeUp, finish]);

  // Un tic por segundo en los últimos 10 s.
  useEffect(() => {
    if (!reading && seconds > 0 && seconds <= 10) playEffect('tick');
  }, [reading, seconds, playEffect]);

  return (
    <CrtFrame className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <p className="text-muted">
          Pregunta {question.position} de {QUESTIONS_PER_DAY}
        </p>
        <Countdown
          seconds={seconds}
          label={reading ? 'Lectura' : 'Tiempo para responder'}
          warnAt={reading ? -1 : 10}
        />
      </div>
      <h2 className="font-display text-2xl leading-snug font-semibold sm:text-3xl">
        {question.prompt}
      </h2>
      <AnswerInput
        disabled={reading || question.closing || timeUp}
        accepted={question.accepted}
        onSubmit={actions.submit}
        onSuggest={actions.suggest}
        onFeedback={(kind) => {
          playEffect(kind === 'accepted' ? 'accepted' : 'rejected');
        }}
      />
      <Button
        variant="secondary"
        className="self-start"
        disabled={reading || question.closing}
        onClick={() => void finish()}
      >
        {question.closing ? 'Cerrando…' : 'Terminar'}
      </Button>
    </CrtFrame>
  );
}

function QuestionSkeleton() {
  return (
    <LoadingStatus>
      <CrtFrame className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <SkeletonBlock className="h-6 w-36" />
          <SkeletonBlock className="h-12 w-20" />
        </div>
        <SkeletonBlock className="h-9 w-3/4" />
        <SkeletonBlock className="h-12 w-full" />
        <SkeletonBlock className="h-11 w-32" />
      </CrtFrame>
    </LoadingStatus>
  );
}

/** Mejor rareza encontrada en una pregunta, o null si no acertó nada. */
function bestTier(reveal: Reveal): Tier | null {
  return reveal.answers.reduce<Tier | null>(
    (best, answer) =>
      best === null || tierPoints(answer.tier) > tierPoints(best) ? answer.tier : best,
    null,
  );
}

/** Sonido de cierre y, después, el de la mejor rareza (distinto para la Reliquia). */
function useRevealSound(reveal: Reveal | null, position: number | null) {
  const { playEffect } = useAudio();
  // Pregunta cuyo revelado ya sonó: suena una vez por pregunta, no en cada render.
  const played = useRef<number | null>(null);
  useEffect(() => {
    if (reveal === null || position === played.current) return;
    played.current = position;
    playEffect('close');
    const best = bestTier(reveal);
    if (best !== null) playEffect(revealEffect(best), 0.35);
  }, [reveal, position, playEffect]);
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
  const { view, offset, challengeDate, actions } = useGameMachine(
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
  useRevealSound(
    view.phase === 'reveal' ? view.revealed.reveal : null,
    view.phase === 'reveal' ? view.revealed.position : null,
  );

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
        <Page title="Jugar" hideTitle>
          <QuestionSkeleton />
        </Page>
      );

    case 'travel':
      return (
        <Page title="Viaje en el tiempo" documentTitle="Jugar" hideTitle>
          <TravelAnimation
            fromYear={Number((challengeDate ?? new Date().toISOString()).slice(0, 4))}
            points={view.totalPoints}
            // Con la fecha del reto jugado, para que Resultados no consulte el día nuevo.
            onDone={() =>
              void navigate(
                '/resultados',
                challengeDate === null ? undefined : { state: { date: challengeDate } },
              )
            }
          />
        </Page>
      );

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
        <Page title="Jugar" hideTitle>
          <QuestionScreen question={view.question} offset={offset} actions={actions} />
        </Page>
      );

    case 'reveal':
      return (
        <Page title="Jugar" hideTitle>
          <CrtFrame className="flex flex-col gap-5">
            <QuestionReveal
              position={view.revealed.position}
              prompt={view.revealed.prompt}
              reveal={view.revealed.reveal}
            />
            {view.isLast ? (
              <Button className="self-start" onClick={actions.travel}>
                Viajar
              </Button>
            ) : (
              <Button
                className="self-start"
                onClick={() => void actions.start(view.revealed.position + 1)}
              >
                Siguiente
              </Button>
            )}
          </CrtFrame>
        </Page>
      );
  }
}
