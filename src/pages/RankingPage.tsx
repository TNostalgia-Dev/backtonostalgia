// Ranking global (spec leaderboard; cambio ranking-global, design.md,
// decisión 5): pestañas por periodo, las 100 primeras filas, la fila propia
// destacada y las invitaciones a jugar o a ponerse nombre. La clasificación
// es el componente compartido con los grupos (src/components/Leaderboard.tsx).
// Solo la ve quien tiene nombre (cambio ranking-solo-con-nombre, design.md,
// decisión 2): hasta saberlo, ni pestañas ni filas.
import { useCallback, useState } from 'react';
import { useAuth } from '../auth/authContext';
import { ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Leaderboard, RankingError, RankingSkeleton } from '../components/Leaderboard';
import { useLeaderboard } from '../components/useLeaderboard';
import { Page } from '../components/Page';
import { useGameApi } from '../game/gameContext';
import type { RankingPeriod } from '../game/types';

/** Con identidad y sin nombre: solo la invitación a ponerse uno (spec leaderboard). */
function NameInvite() {
  return (
    <CrtFrame className="flex flex-col gap-5">
      <p className="text-2xl">Ponte un nombre para ver el ranking.</p>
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
  const current = leaderboard.current;

  // Si tiene nombre lo dice la primera respuesta; se recuerda para que las
  // pestañas no desaparezcan mientras carga otro periodo.
  const [hasName, setHasName] = useState<boolean>();
  if (current?.status === 'ready' && current.ranking.has_name !== hasName) {
    setHasName(current.ranking.has_name);
  }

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

  if (hasName === false) {
    return (
      <Page title="Ranking">
        <NameInvite />
      </Page>
    );
  }

  return (
    <Page title="Ranking">
      <CrtFrame className="flex flex-col gap-5">
        {hasName ? (
          <Leaderboard state={leaderboard} />
        ) : current?.status === 'error' ? (
          <RankingError message={current.message} onRetry={leaderboard.retry} />
        ) : (
          <RankingSkeleton />
        )}
      </CrtFrame>
    </Page>
  );
}
