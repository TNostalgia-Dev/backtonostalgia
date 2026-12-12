// Carga de la clasificación por periodos, compartida por el ranking global y
// el de cada grupo (cambio grupos, design.md, decisión 7). La pinta
// Leaderboard.tsx.
import { useEffect, useState } from 'react';
import { GameFailure } from '../game/gameApi';
import type { Ranking, RankingPeriod } from '../game/types';

export interface PeriodInfo {
  id: RankingPeriod;
  label: string;
  /** Nombre accesible de la lista. */
  listLabel: string;
  empty: string;
  /** Con nombre, sin retos terminados en el periodo. */
  notPlayed: string;
}

export const PERIODS: readonly PeriodInfo[] = [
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

export type Loaded = { status: 'error'; message: string } | { status: 'ready'; ranking: Ranking };

export interface LeaderboardState {
  period: RankingPeriod;
  setPeriod: (period: RankingPeriod) => void;
  /** undefined mientras carga. */
  current: Loaded | undefined;
  retry: () => void;
}

/**
 * Carga la clasificación del periodo elegido y recuerda las ya cargadas
 * mientras la pantalla está abierta. Con enabled a false no consulta nada.
 * load debe ser estable (useCallback). Si cambia load o version (por ejemplo,
 * tras cambiar un nombre en el grupo), se olvida lo cargado y se vuelve a pedir.
 */
export function useLeaderboard(
  load: (period: RankingPeriod) => Promise<Ranking>,
  enabled: boolean,
  version = 0,
): LeaderboardState {
  const [period, setPeriod] = useState<RankingPeriod>('day');
  const [loaded, setLoaded] = useState<Partial<Record<RankingPeriod, Loaded>>>({});
  const [source, setSource] = useState({ load, version });
  if (source.load !== load || source.version !== version) {
    setSource({ load, version });
    setLoaded({});
  }
  const current = loaded[period];

  useEffect(() => {
    if (!enabled || current !== undefined) return;
    let active = true;
    load(period).then(
      (ranking) => {
        if (active) setLoaded((now) => ({ ...now, [period]: { status: 'ready', ranking } }));
      },
      (reason: unknown) => {
        if (!active) return;
        const message =
          reason instanceof GameFailure ? reason.message : 'No se ha podido cargar el ranking.';
        setLoaded((now) => ({ ...now, [period]: { status: 'error', message } }));
      },
    );
    return () => {
      active = false;
    };
  }, [load, enabled, period, current]);

  return {
    period,
    setPeriod,
    current,
    retry: () => {
      setLoaded((now) => {
        const rest = { ...now };
        delete rest[period];
        return rest;
      });
    },
  };
}
