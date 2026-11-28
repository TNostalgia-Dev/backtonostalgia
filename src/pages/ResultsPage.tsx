// Pantalla final (spec time-travel-results): año de destino con el tema de su
// época, curiosidades de ese año, desglose de la partida, aviso del límite de
// 1850 y cuenta atrás hasta el siguiente reto.
import { useEffect, useLayoutEffect, useState } from 'react';
import { useMusic } from '../audio/audioContext';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { curiositiesFor } from '../content/years';
import { eraForYear, eraName } from '../domain/eras';
import { shareText } from '../domain/shareText';
import { TIER_INFO } from '../domain/tiers';
import { MIN_YEAR, travelInTime } from '../domain/yearTravel';
import { formatDuration, serverOffset, useServerNow } from '../game/clock';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import { ShareButton } from '../game/ShareButton';
import type { DayResults } from '../game/types';

type Loaded =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; results: DayResults | null; nextChallengeAt: number; offset: number };

function NextChallenge({ at, offset }: { at: number; offset: number }) {
  const now = useServerNow(offset, 1000);
  if (now >= at) {
    return (
      <div className="flex flex-col gap-3">
        <p>¡Ya hay un reto nuevo!</p>
        <ButtonLink to="/" className="self-start">
          Jugar
        </ButtonLink>
      </div>
    );
  }
  return (
    <p>
      El próximo reto empieza en{' '}
      <span
        role="timer"
        className="font-display text-accent-2 neon-text text-xl font-extrabold italic tabular-nums"
      >
        {formatDuration(at - now)}
      </span>
    </p>
  );
}

/** Aplica el tema de la época a toda la página mientras se muestra (antes de pintar, sin parpadeo). */
function useEraTheme(era: string | null) {
  useLayoutEffect(() => {
    if (era === null) return;
    const root = document.documentElement;
    root.dataset.era = era;
    return () => {
      delete root.dataset.era;
    };
  }, [era]);
}

function Results({
  results,
  nextChallengeAt,
  offset,
}: {
  results: DayResults;
  nextChallengeAt: number;
  offset: number;
}) {
  const challengeYear = Number(results.challenge_date.slice(0, 4));
  const points = results.total_points ?? 0;
  const travel = travelInTime(challengeYear, points);
  const era = eraForYear(travel.year);
  useEraTheme(era);
  useMusic();
  const curiosities = curiositiesFor(travel.year);
  const publicUrl = import.meta.env.VITE_PUBLIC_URL;
  const share = shareText({
    number: results.number,
    challengeYear,
    totalPoints: points,
    questions: results.questions.map((question) => question.answers.map((answer) => answer.tier)),
    url: publicUrl === undefined || publicUrl === '' ? window.location.origin : publicUrl,
  });

  return (
    <Page
      title={results.number === null ? 'Tu viaje' : `Reto #${String(results.number)}`}
      documentTitle="Resultados"
      hideTitle
    >
      <CrtFrame className="flex flex-col items-center gap-3 text-center">
        <p className="font-display text-muted text-sm font-semibold tracking-widest uppercase">
          {eraName(era)}
        </p>
        <p
          className="font-display text-accent neon-text text-7xl font-black italic sm:text-8xl"
          aria-label={`Has viajado a ${String(travel.year)}`}
        >
          {travel.year}
        </p>
        <p className="text-2xl">
          {points === 0
            ? 'Te has quedado en el presente.'
            : `Has retrocedido ${String(travel.yearsBack)} ${travel.yearsBack === 1 ? 'año' : 'años'}.`}
        </p>
        {travel.reachedLimit && (
          <p className="border-accent-2 text-accent-2 bg-accent-2/10 rounded-sm border px-3 py-1 text-xl">
            ¡Has llegado al límite del viaje! Por ahora no se puede ir más atrás de {MIN_YEAR}.
          </p>
        )}
        <ShareButton text={share} />
      </CrtFrame>

      {curiosities.length > 0 && (
        <CrtFrame className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
            Qué pasaba en {travel.year}
          </h2>
          <ul className="flex flex-col gap-2">
            {curiosities.map((curiosity) => (
              <li key={curiosity.text} className="text-xl">
                {curiosity.text}{' '}
                <a
                  href={curiosity.source}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted underline"
                >
                  Fuente
                </a>
              </li>
            ))}
          </ul>
        </CrtFrame>
      )}

      <CrtFrame className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
          Tu partida: {points} {points === 1 ? 'punto' : 'puntos'}
        </h2>
        <p className="text-muted">
          El % indica cuántos jugadores que cerraron la pregunta dieron la misma respuesta.
          {results.provisional && ' Son provisionales: el día sigue abierto.'}
        </p>
        <ol className="flex flex-col gap-4" aria-label="Desglose por pregunta">
          {results.questions.map((question) => (
            <li key={question.position} className="flex flex-col gap-1">
              <p className="flex justify-between gap-3">
                <span>
                  {question.position}. {question.prompt}
                </span>
                <strong className="text-accent">+{question.points}</strong>
              </p>
              {question.answers.length === 0 ? (
                <p className="text-muted">Sin respuestas · La Reliquia era {question.reliquia}</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {question.answers.map((answer) => (
                    <li
                      key={answer.label}
                      className="border-accent/30 bg-accent/5 rounded-sm border px-2 text-lg"
                    >
                      <span aria-hidden="true">{TIER_INFO[answer.tier].emoji}</span> {answer.label}{' '}
                      <span className="text-muted">
                        {TIER_INFO[answer.tier].label} · +{answer.points}
                      </span>{' '}
                      <span
                        className="text-accent-2"
                        title="Jugadores que cerraron esta pregunta y dieron esta respuesta"
                      >
                        · {answer.percent} %
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </CrtFrame>

      <CrtFrame>
        <NextChallenge at={nextChallengeAt} offset={offset} />
      </CrtFrame>
    </Page>
  );
}

function ResultsSkeleton() {
  return (
    <LoadingStatus>
      <CrtFrame className="flex flex-col items-center gap-3">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="h-20 w-56 sm:h-24 sm:w-72" />
        <SkeletonBlock className="h-7 w-64 max-w-full" />
        <SkeletonBlock className="h-11 w-32" />
      </CrtFrame>
      <CrtFrame className="flex flex-col gap-4">
        <SkeletonBlock className="h-7 w-1/2" />
        <SkeletonBlock className="h-5 w-full" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="flex justify-between gap-3">
              <SkeletonBlock className="h-6 w-1/2" />
              <SkeletonBlock className="h-6 w-10" />
            </div>
            <div className="flex flex-wrap gap-2">
              <SkeletonBlock className="h-7 w-36" />
              <SkeletonBlock className="h-7 w-28" />
            </div>
          </div>
        ))}
      </CrtFrame>
      <CrtFrame>
        <SkeletonBlock className="h-7 w-2/3" />
      </CrtFrame>
    </LoadingStatus>
  );
}

export function ResultsPage() {
  const auth = useAuth();
  const api = useGameApi();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (auth.status !== 'ready') return;
    let active = true;
    Promise.all([api.getDayResults(), api.getToday()]).then(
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
  }, [api, auth.status, attempt]);

  if (loaded.status === 'loading') {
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
  if (results?.completed_at == null) {
    return (
      <Page title="Resultados">
        <p>
          {results === null
            ? 'Todavía no has jugado el reto de hoy.'
            : 'Termina las tres preguntas para viajar en el tiempo.'}
        </p>
        {/* Sin empezar, a la portada (reglas); a medias, se retoma directamente. */}
        <ButtonLink to={results === null ? '/' : '/jugar'} className="self-start">
          {results === null ? 'Jugar' : 'Seguir jugando'}
        </ButtonLink>
      </Page>
    );
  }

  return (
    <Results results={results} nextChallengeAt={loaded.nextChallengeAt} offset={loaded.offset} />
  );
}
