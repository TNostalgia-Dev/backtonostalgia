// Clasificación por periodos, compartida por el ranking global y el de cada
// grupo (cambio grupos, design.md, decisión 7): pestañas, skeleton, error con
// "Reintentar", las 100 primeras filas, la fila propia destacada y, en un
// grupo, filas que se despliegan para ver las respuestas de otro miembro.
import { useId, useState, type ReactNode } from 'react';
import type { Ranking, RankingPeriod, RankingRow } from '../game/types';
import { Button } from './Button';
import { LoadingStatus, SkeletonBlock } from './Skeleton';
import { PERIODS, type LeaderboardState, type PeriodInfo } from './useLeaderboard';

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

/** Para desplegar filas: cuáles se pueden abrir y qué se ve al abrirlas. */
export interface RowDetails {
  canExpand: (row: RankingRow) => boolean;
  render: (row: RankingRow) => ReactNode;
}

const ROW_GRID = 'grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-3 px-3 py-1.5';

function RowCells({ row, expanded }: { row: RankingRow; expanded?: boolean }) {
  return (
    <>
      <span className="font-display text-accent-2 text-xl font-black italic tabular-nums">
        {row.position}
      </span>
      <span className="truncate text-xl">
        {row.name}
        {row.me && <span className="text-muted"> (tú)</span>}
        {expanded !== undefined && (
          <span aria-hidden="true" className="text-muted ml-2 text-base">
            {expanded ? '▴' : '▾'}
          </span>
        )}
      </span>
      <span className="font-display text-lg font-extrabold whitespace-nowrap italic tabular-nums">
        {formatPoints(row.points)} <span className="text-muted text-sm">pts</span>
      </span>
    </>
  );
}

/** Una fila: posición, nombre y puntos. La propia va destacada. */
function Row({ row, details }: { row: RankingRow; details?: RowDetails }) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const expandable = details?.canExpand(row) === true;
  const frame = row.me
    ? 'border-accent bg-accent/10 shadow-[inset_0_0_12px_-4px_var(--color-accent)]'
    : 'border-line border-dashed border-x-transparent border-t-transparent';

  return (
    <li aria-current={row.me ? 'true' : undefined} className={`rounded-sm border ${frame}`}>
      {expandable ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => {
            setExpanded((open) => !open);
          }}
          className={`${ROW_GRID} hover:bg-accent/10 w-full rounded-sm text-left`}
        >
          <RowCells row={row} expanded={expanded} />
        </button>
      ) : (
        <div className={ROW_GRID}>
          <RowCells row={row} />
        </div>
      )}
      {expandable && expanded && (
        <div id={panelId} className="px-3 pt-1 pb-3">
          {details?.render(row)}
        </div>
      )}
    </li>
  );
}

function RankingView({
  ranking,
  info,
  details,
}: {
  ranking: Ranking;
  info: PeriodInfo;
  details?: RowDetails;
}) {
  const meOutside = ranking.me !== null && !ranking.rows.some((row) => row.me);

  return (
    <>
      {ranking.rows.length === 0 ? (
        <p className="text-muted text-xl">{info.empty}</p>
      ) : (
        <ol aria-label={info.listLabel} className="flex flex-col gap-1">
          {ranking.rows.map((row) => (
            <Row
              key={row.id === undefined ? `${String(row.position)}-${row.name}` : String(row.id)}
              row={row}
              details={details}
            />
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

/** Filas grises mientras carga (también sin pestañas, en el ranking global). */
export function RankingSkeleton() {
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

/** Error de carga con "Reintentar" (también sin pestañas, en el ranking global). */
export function RankingError({ message, onRetry }: { message: string; onRetry: () => void }) {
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

/**
 * Pestañas y clasificación del periodo elegido, sin panel: lo pone la página.
 * details despliega filas; quien lo usa decide en qué periodos lo pasa.
 */
export function Leaderboard({ state, details }: { state: LeaderboardState; details?: RowDetails }) {
  const { period, setPeriod, current, retry } = state;
  const info = PERIODS.find((p) => p.id === period) ?? PERIODS[0]!;

  return (
    <>
      <PeriodTabs period={period} onChange={setPeriod} />
      {current === undefined && <RankingSkeleton />}
      {current?.status === 'error' && <RankingError message={current.message} onRetry={retry} />}
      {current?.status === 'ready' && (
        <RankingView ranking={current.ranking} info={info} details={details} />
      )}
    </>
  );
}
