import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { TIER_INFO, TIERS } from '../domain/tiers';
import { MIN_YEAR } from '../domain/yearTravel';
import { serverOffset } from '../game/clock';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import { viewFromToday, type GameView } from '../game/machine';
import { NextChallenge } from '../game/NextChallenge';

type Loaded =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; view: GameView; nextChallengeAt: number; offset: number };

/** Solo el botón "Jugar" de la portada arranca el reloj (spec daily-challenge). */
function PlayLink() {
  return (
    <ButtonLink to="/jugar" state={{ autostart: true }} className="px-10 text-lg">
      Jugar
    </ButtonLink>
  );
}

/** Acción principal según el estado del día (spec daily-challenge). */
function DayAction({ view }: { view: GameView }) {
  switch (view.phase) {
    case 'done':
      return (
        <ButtonLink to="/resultados" className="px-10 text-lg">
          Ver tus resultados
        </ButtonLink>
      );
    case 'question':
    case 'reveal':
      return (
        <ButtonLink to="/jugar" className="px-10 text-lg">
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
      return <PlayLink />;
  }
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <>
      <p role="alert" className="text-danger">
        {message}
      </p>
      <Button onClick={onRetry}>Reintentar</Button>
    </>
  );
}

export function HomePage() {
  const auth = useAuth();
  const api = useGameApi();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Sin identidad guardada no hay nada que consultar: la identidad se crea al
  // pulsar "Jugar" (spec player-account).
  const newVisitor = auth.status === 'ready' && auth.player === null;

  useEffect(() => {
    if (auth.status !== 'ready' || newVisitor) return;
    let active = true;
    api.getToday().then(
      (today) => {
        if (!active) return;
        setLoaded({
          status: 'ready',
          view: viewFromToday(today),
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
              : 'No se ha podido conectar con el juego. Inténtalo de nuevo.',
        });
      },
    );
    return () => {
      active = false;
    };
  }, [api, auth.status, newVisitor, attempt]);

  // Vuelve a consultar el día (Reintentar y al llegar la hora del siguiente reto).
  const reload = useCallback(() => {
    setLoaded({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  let action;
  if (auth.status === 'error') {
    action = <LoadError message={auth.error ?? ''} onRetry={auth.retry} />;
  } else if (newVisitor) {
    action = <PlayLink />;
  } else if (loaded.status === 'error') {
    action = <LoadError message={loaded.message} onRetry={reload} />;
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
      {/* Primera pantalla: solo el lema y la acción, bajo el letrero (spec daily-challenge). */}
      <div className="flex min-h-[calc(100svh-var(--header-h,0px)-1.25rem)] flex-col items-center text-center">
        <div className="flex flex-1 flex-col items-center justify-center gap-8">
          <p className="text-ink flex flex-col gap-1 text-2xl sm:text-3xl">
            <span>3 temas · 1 minuto por tema</span>
            <span className="text-accent-2">cuanto más rara la respuesta, más atrás viajas</span>
          </p>
          <div className="flex flex-col items-center gap-4">{action}</div>
          {loaded.status === 'ready' && loaded.view.phase === 'done' && (
            // Al llegar a 0, se vuelve a pedir el día para ofrecer el reto nuevo.
            <NextChallenge at={loaded.nextChallengeAt} offset={loaded.offset} onReached={reload} />
          )}
        </div>
        <a
          href="#como-se-juega"
          className="text-muted hover:text-ink mb-2 text-lg transition-colors"
        >
          Cómo se juega <span aria-hidden="true">↓</span>
        </a>
      </div>

      <CrtFrame className="flex flex-col gap-4">
        <h2 id="como-se-juega" className="font-display text-2xl font-black uppercase italic">
          Cómo se juega
        </h2>
        <p className="text-xl">
          Cada día hay 3 temas. Tienes 3 segundos para leer cada uno y 1 minuto para escribir todo
          lo que se te ocurra que encaje.
        </p>
        <p className="text-xl">
          Solo sabrás si tus respuestas valen: su rareza la descubres al acabar el minuto, cuando se
          encienden como estrellas.
        </p>
      </CrtFrame>

      <CrtFrame className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-black uppercase italic">Las rarezas</h2>
        <p className="text-xl">
          Cuanto menos gente da una respuesta, más rara es y más puntos vale.
        </p>
        <ul className="flex flex-col gap-2 text-xl" aria-label="Rarezas">
          {TIERS.map((tier) => (
            <li
              key={tier}
              data-tier={tier}
              className="border-line flex items-center gap-4 border-b border-dashed pb-2"
            >
              <span className="grid w-7 shrink-0 place-items-center" aria-hidden="true">
                <span className="reveal-star-dot" />
              </span>
              <span className="flex-1">{TIER_INFO[tier].label}</span>
              <span className="text-muted">
                {TIER_INFO[tier].points} {TIER_INFO[tier].points === 1 ? 'punto' : 'puntos'}
              </span>
            </li>
          ))}
        </ul>
      </CrtFrame>

      <CrtFrame className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-black uppercase italic">El viaje en el tiempo</h2>
        <p className="text-xl">
          Cada punto te lleva <strong className="text-accent-2">un año atrás</strong>. Al acabar
          cada tema pulsas «Viajar» y saltas tantos años como puntos hayas sumado, desde el año de
          hoy y como mucho hasta {MIN_YEAR}.
        </p>
      </CrtFrame>
    </Page>
  );
}
