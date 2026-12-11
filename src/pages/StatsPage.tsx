// Estadísticas del jugador (spec player-progress): días jugados, media, mejor
// puntuación con su año de destino, año más antiguo, rachas y respuestas
// encontradas de cada rareza.
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { TIER_INFO, TIERS } from '../domain/tiers';
import { MIN_YEAR, travelInTime } from '../domain/yearTravel';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import type { MyStats } from '../game/types';

type Loaded =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; stats: MyStats };

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-accent/30 bg-bg/50 flex flex-col gap-1 rounded-sm border p-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-display text-accent text-3xl font-black italic">{children}</dd>
    </div>
  );
}

function plural(n: number, one: string, many: string): string {
  return `${String(n)} ${n === 1 ? one : many}`;
}

function StatsView({ stats }: { stats: MyStats }) {
  const bestYear =
    stats.best_points === null || stats.best_date === null
      ? null
      : travelInTime(Number(stats.best_date.slice(0, 4)), stats.best_points).year;
  const oldestYear = stats.furthest_year === null ? null : Math.max(MIN_YEAR, stats.furthest_year);

  return (
    <>
      <CrtFrame>
        <dl className="grid grid-cols-2 gap-3">
          <Stat label="Días jugados">{stats.days_played}</Stat>
          <Stat label="Puntuación media">
            {stats.average_points === null ? '—' : stats.average_points.toLocaleString('es-ES')}
          </Stat>
          <Stat label="Racha actual">{plural(stats.current_streak, 'día', 'días')}</Stat>
          <Stat label="Mejor racha">{plural(stats.best_streak, 'día', 'días')}</Stat>
          <Stat label="Mejor puntuación">
            {stats.best_points === null
              ? '—'
              : `${String(stats.best_points)} → ${String(bestYear)}`}
          </Stat>
          <Stat label="Año más antiguo">{oldestYear ?? '—'}</Stat>
        </dl>
      </CrtFrame>

      <CrtFrame className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
          Respuestas encontradas
        </h2>
        <ul aria-label="Respuestas por rareza" className="flex flex-col gap-1">
          {[...TIERS].reverse().map((tier) => (
            // La estrella de cada rareza, como en la portada y en el revelado.
            <li
              key={tier}
              data-tier={tier}
              className="border-line flex items-center gap-4 border-b border-dashed text-xl"
            >
              <span className="grid w-7 shrink-0 place-items-center" aria-hidden="true">
                <span className="reveal-star-dot" />
              </span>
              <span className="flex-1">{TIER_INFO[tier].label}</span>
              <strong>{stats.found_by_tier[tier]}</strong>
            </li>
          ))}
        </ul>
      </CrtFrame>
    </>
  );
}

function StatsSkeleton() {
  return (
    <LoadingStatus>
      <CrtFrame>
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="border-accent/30 bg-bg/50 flex flex-col gap-2 rounded-sm border p-3"
            >
              <SkeletonBlock className="h-5 w-2/3" />
              <SkeletonBlock className="h-8 w-1/2" />
            </div>
          ))}
        </div>
      </CrtFrame>
      <CrtFrame className="flex flex-col gap-3">
        <SkeletonBlock className="h-7 w-3/5" />
        {Array.from({ length: TIERS.length }, (_, i) => (
          <div
            key={i}
            className="border-line flex justify-between gap-4 border-b border-dashed py-1"
          >
            <SkeletonBlock className="h-5 w-1/3" />
            <SkeletonBlock className="h-5 w-8" />
          </div>
        ))}
      </CrtFrame>
    </LoadingStatus>
  );
}

export function StatsPage() {
  const auth = useAuth();
  const api = useGameApi();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Sin identidad en este navegador aún no hay nada que contar.
  const newVisitor = auth.status === 'ready' && auth.player === null;

  useEffect(() => {
    if (auth.status !== 'ready' || newVisitor) return;
    let active = true;
    api.getMyStats().then(
      (stats) => {
        if (active) setLoaded({ status: 'ready', stats });
      },
      (reason: unknown) => {
        if (active) {
          setLoaded({
            status: 'error',
            message:
              reason instanceof GameFailure
                ? reason.message
                : 'No se han podido cargar tus estadísticas.',
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [api, auth.status, newVisitor, attempt]);

  // Sin retos terminados solo se ve la tarjeta; el título queda para lectores de pantalla.
  const empty = newVisitor || (loaded.status === 'ready' && loaded.stats.days_played === 0);

  return (
    <Page title="Estadísticas" hideTitle={empty}>
      {loaded.status === 'loading' && !newVisitor && <StatsSkeleton />}
      {loaded.status === 'error' && (
        <>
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
        </>
      )}
      {empty && (
        <CrtFrame className="flex flex-col gap-5">
          <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
            Aún no hay estadísticas
          </h2>
          <p className="text-2xl">Termina tu primer reto para empezar tu racha.</p>
          <ButtonLink to="/" className="self-start">
            Ir al reto de hoy
          </ButtonLink>
        </CrtFrame>
      )}
      {!newVisitor && loaded.status === 'ready' && loaded.stats.days_played > 0 && (
        <StatsView stats={loaded.stats} />
      )}
    </Page>
  );
}
