import { useEffect, useState } from 'react';
import { useMusic } from '../audio/audioContext';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { TIER_INFO, TIERS } from '../domain/tiers';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import { viewFromToday, type GameView } from '../game/machine';

type Loaded =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; view: GameView };

/** Acción principal según el estado del día (spec daily-challenge). */
function DayAction({ view }: { view: GameView }) {
  switch (view.phase) {
    case 'done':
      return (
        <ButtonLink to="/resultados" className="self-start">
          Ver tus resultados
        </ButtonLink>
      );
    case 'question':
    case 'reveal':
      return (
        <ButtonLink to="/jugar" className="self-start">
          Seguir jugando
        </ButtonLink>
      );
    case 'unavailable':
      return (
        <p className="text-xl">
          Hoy no hay reto. El siguiente empieza el{' '}
          {new Date(view.nextChallengeAt).toLocaleString('es-ES', {
            dateStyle: 'long',
            timeStyle: 'short',
          })}
          .
        </p>
      );
    default:
      // Solo el botón "Jugar" de la portada arranca el reloj.
      return (
        <ButtonLink to="/jugar" state={{ autostart: true }} className="self-start">
          Jugar
        </ButtonLink>
      );
  }
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <>
      <p role="alert" className="text-danger">
        {message}
      </p>
      <Button className="self-start" onClick={onRetry}>
        Reintentar
      </Button>
    </>
  );
}

export function HomePage() {
  useMusic();
  const auth = useAuth();
  const api = useGameApi();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (auth.status !== 'ready') return;
    let active = true;
    api.getToday().then(
      (today) => {
        if (active) setLoaded({ status: 'ready', view: viewFromToday(today) });
      },
      (reason: unknown) => {
        if (!active) return;
        setLoaded({
          status: 'error',
          message:
            reason instanceof GameFailure
              ? reason.message
              : 'No se ha podido conectar con el juego. Inténtalo de nuevo.',
        });
      },
    );
    return () => {
      active = false;
    };
  }, [api, auth.status, attempt]);

  let action;
  if (auth.status === 'error') {
    action = <LoadError message={auth.error ?? ''} onRetry={auth.retry} />;
  } else if (loaded.status === 'error') {
    action = (
      <LoadError
        message={loaded.message}
        onRetry={() => {
          setLoaded({ status: 'loading' });
          setAttempt((n) => n + 1);
        }}
      />
    );
  } else if (loaded.status === 'ready') {
    action = <DayAction view={loaded.view} />;
  } else {
    action = (
      <LoadingStatus>
        <SkeletonBlock className="h-12 w-32" />
      </LoadingStatus>
    );
  }

  return (
    <Page title="El reto de hoy" documentTitle="Inicio" hideTitle>
      <CrtFrame className="flex flex-col gap-5">
        <p className="text-2xl">
          3 preguntas. 3 segundos para leer cada una y 1 minuto para responder. Escribe todas las
          respuestas que se te ocurran: cuanto más raras, más puntos.
        </p>
        <p className="text-2xl">
          Cada punto te lleva <strong className="text-accent-2">un año atrás</strong> en el tiempo.
        </p>
        <ul className="grid grid-cols-1 gap-1 text-xl sm:grid-cols-2" aria-label="Rarezas">
          {TIERS.map((tier) => (
            <li
              key={tier}
              className="border-line flex justify-between gap-4 border-b border-dashed"
            >
              <span>
                {TIER_INFO[tier].emoji} {TIER_INFO[tier].label}
              </span>
              <span className="text-muted">
                {TIER_INFO[tier].points} {TIER_INFO[tier].points === 1 ? 'punto' : 'puntos'}
              </span>
            </li>
          ))}
        </ul>
        {action}
      </CrtFrame>
    </Page>
  );
}
