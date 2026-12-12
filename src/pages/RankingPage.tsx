// Ranking global (spec leaderboard; cambio ranking-global, design.md,
// decisión 5): pestañas por periodo, las 100 primeras filas, la fila propia
// destacada y las invitaciones a jugar o a ponerse nombre.
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import type { Ranking, RankingPeriod, RankingRow } from '../game/types';

interface PeriodInfo {
  id: RankingPeriod;
  label: string;
  /** Nombre accesible de la lista. */
  listLabel: string;
  empty: string;
  /** Con nombre, sin retos terminados en el periodo. */
  notPlayed: string;
}

const PERIODS: readonly PeriodInfo[] = [
  {
    id: 'day',
    label: 'Hoy',
    listLabel: 'Ranking de hoy',
    empty: 'Aún no hay nadie en el ranking de hoy.',
    notPlayed: 'Aún no has terminado el reto de hoy.',
  },
  {
    id: 'week',
    label: 'Semana',
    listLabel: 'Ranking de la semana',
    empty: 'Aún no hay nadie en el ranking de esta semana.',
    notPlayed: 'Aún no has terminado ningún reto esta semana.',
  },
  {
    id: 'month',
    label: 'Mes',
    listLabel: 'Ranking del mes',
    empty: 'Aún no hay nadie en el ranking de este mes.',
    notPlayed: 'Aún no has terminado ningún reto este mes.',
  },
  {
    id: 'all',
    label: 'Histórico',
    listLabel: 'Ranking histórico',
    empty: 'Aún no hay nadie en el ranking.',
    notPlayed: 'Aún no has terminado ningún reto.',
  },
];

type Loaded = { status: 'error'; message: string } | { status: 'ready'; ranking: Ranking };

const formatPoints = (points: number) => points.toLocaleString('es-ES');

function plural(n: number, one: string, many: string): string {
  return `${formatPoints(n)} ${n === 1 ? one : many}`;
}

/** Selector de periodo: botones con aria-pressed, como el interruptor de sonido. */
function PeriodTabs({
  period,
  onChange,
}: {
  period: RankingPeriod;
  onChange: (period: RankingPeriod) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Periodo"
      className="border-line/80 bg-bg/60 grid grid-cols-4 gap-0.5 rounded-full border p-1"
    >
      {PERIODS.map(({ id, label }) => {
        const selected = id === period;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => {
              onChange(id);
            }}
            className={`font-display min-h-10 rounded-full px-1 text-xs font-extrabold tracking-wide uppercase italic transition-[color,background-color,box-shadow] duration-200 sm:text-sm ${
              selected
                ? 'bg-accent/15 text-ink shadow-[inset_0_0_12px_-4px_var(--color-accent)]'
                : 'text-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Una fila: posición, nombre y puntos. La propia va destacada. */
function Row({ row }: { row: RankingRow }) {
  return (
    <li
      aria-current={row.me ? 'true' : undefined}
      className={`grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-3 rounded-sm border px-3 py-1.5 ${
        row.me
          ? 'border-accent bg-accent/10 shadow-[inset_0_0_12px_-4px_var(--color-accent)]'
          : 'border-line border-dashed border-x-transparent border-t-transparent'
      }`}
    >
      <span className="font-display text-accent-2 text-xl font-black italic tabular-nums">
        {row.position}
      </span>
      <span className="truncate text-xl">
        {row.name}
        {row.me && <span className="text-muted"> (tú)</span>}
      </span>
      <span className="font-display text-lg font-extrabold whitespace-nowrap italic tabular-nums">
        {formatPoints(row.points)} <span className="text-muted text-sm">pts</span>
      </span>
    </li>
  );
}

function RankingView({ ranking, info }: { ranking: Ranking; info: PeriodInfo }) {
  const meOutside = ranking.me !== null && !ranking.rows.some((row) => row.me);

  return (
    <>
      {ranking.rows.length === 0 ? (
        <p className="text-muted text-xl">{info.empty}</p>
      ) : (
        <ol aria-label={info.listLabel} className="flex flex-col gap-1">
          {ranking.rows.map((row) => (
            <Row key={`${String(row.position)}-${row.name}`} row={row} />
          ))}
        </ol>
      )}
      {meOutside && ranking.me !== null && (
        <>
          <p aria-hidden="true" className="text-muted text-center leading-none">
            ···
          </p>
          <ol aria-label="Tu posición" className="flex flex-col">
            <Row row={{ ...ranking.me, me: true }} />
          </ol>
        </>
      )}
      {ranking.total > 0 && (
        <p className="text-muted">{plural(ranking.total, 'jugador', 'jugadores')} en el ranking</p>
      )}
      {ranking.has_name && ranking.me === null && <p className="text-xl">{info.notPlayed}</p>}
    </>
  );
}

function RankingSkeleton() {
  return (
    <LoadingStatus className="flex flex-col gap-1">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-3 py-2">
          <SkeletonBlock className="h-6 w-6" />
          <SkeletonBlock className="h-6 w-2/3" />
          <SkeletonBlock className="h-6 w-14" />
        </div>
      ))}
    </LoadingStatus>
  );
}

/** Con identidad y sin nombre: invitación a ponerse uno (spec leaderboard). */
function NameInvite() {
  return (
    <CrtFrame className="flex flex-col gap-5">
      <p className="text-2xl">Ponte un nombre para aparecer en el ranking.</p>
      <ButtonLink to="/cuenta" className="self-start">
        Elegir nombre
      </ButtonLink>
    </CrtFrame>
  );
}

export function RankingPage() {
  const auth = useAuth();
  const api = useGameApi();
  const [period, setPeriod] = useState<RankingPeriod>('day');
  const [loaded, setLoaded] = useState<Partial<Record<RankingPeriod, Loaded>>>({});
  const [attempt, setAttempt] = useState(0);
  // Rankings ya cargados mientras la pantalla está abierta (design.md, decisión 5).
  const cache = useRef(new Map<RankingPeriod, Ranking>());
  // Sin identidad no se consulta nada ni se crea una (spec leaderboard).
  const newVisitor = auth.status === 'ready' && auth.player === null;

  useEffect(() => {
    if (auth.status !== 'ready' || newVisitor || cache.current.has(period)) return;
    let active = true;
    api.getRanking(period).then(
      (ranking) => {
        if (!active) return;
        cache.current.set(period, ranking);
        setLoaded((current) => ({ ...current, [period]: { status: 'ready', ranking } }));
      },
      (reason: unknown) => {
        if (!active) return;
        const message =
          reason instanceof GameFailure ? reason.message : 'No se ha podido cargar el ranking.';
        setLoaded((current) => ({ ...current, [period]: { status: 'error', message } }));
      },
    );
    return () => {
      active = false;
    };
  }, [api, auth.status, newVisitor, period, attempt]);

  if (newVisitor) {
    return (
      <Page title="Ranking">
        <CrtFrame className="flex flex-col gap-5">
          <p className="text-2xl">Juega tu primer reto para ver el ranking.</p>
          <ButtonLink to="/" className="self-start">
            Ir al reto de hoy
          </ButtonLink>
        </CrtFrame>
      </Page>
    );
  }

  const info = PERIODS.find((p) => p.id === period)!;
  const current = loaded[period];

  return (
    <Page title="Ranking">
      <CrtFrame className="flex flex-col gap-5">
        <PeriodTabs period={period} onChange={setPeriod} />
        {current === undefined && <RankingSkeleton />}
        {current?.status === 'error' && (
          <>
            <p role="alert" className="text-danger">
              {current.message}
            </p>
            <Button
              className="self-start"
              onClick={() => {
                setLoaded((loadedNow) => {
                  const rest = { ...loadedNow };
                  delete rest[period];
                  return rest;
                });
                setAttempt((n) => n + 1);
              }}
            >
              Reintentar
            </Button>
          </>
        )}
        {current?.status === 'ready' && <RankingView ranking={current.ranking} info={info} />}
      </CrtFrame>
      {current?.status === 'ready' && !current.ranking.has_name && <NameInvite />}
    </Page>
  );
}
