// Ranking global (spec leaderboard; cambio ranking-global, design.md,
// decisión 5): pestañas por periodo, las 100 primeras filas, la fila propia
// destacada y las invitaciones a jugar o a ponerse nombre. La clasificación
// es el componente compartido con los grupos (src/components/Leaderboard.tsx).
import { useCallback } from 'react';
import { useAuth } from '../auth/authContext';
import { ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Leaderboard } from '../components/Leaderboard';
import { useLeaderboard } from '../components/useLeaderboard';
import { Page } from '../components/Page';
import { useGameApi } from '../game/gameContext';
import type { RankingPeriod } from '../game/types';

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
  // Sin identidad no se consulta nada ni se crea una (spec leaderboard).
  const newVisitor = auth.status === 'ready' && auth.player === null;
  const load = useCallback((period: RankingPeriod) => api.getRanking(period), [api]);
  const leaderboard = useLeaderboard(load, auth.status === 'ready' && !newVisitor);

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

  const current = leaderboard.current;

  return (
    <Page title="Ranking">
      <CrtFrame className="flex flex-col gap-5">
        <Leaderboard state={leaderboard} />
      </CrtFrame>
      {current?.status === 'ready' && !current.ranking.has_name && <NameInvite />}
    </Page>
  );
}
