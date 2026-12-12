import { Route, Routes } from 'react-router';
import { Layout } from './layout/Layout';
import { HomePage } from './pages/HomePage';
import { AccountPage } from './pages/AccountPage';
import { CreditsPage } from './pages/CreditsPage';
import { GroupPage } from './pages/GroupPage';
import { GroupsPage } from './pages/GroupsPage';
import { JoinGroupPage } from './pages/JoinGroupPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlayPage } from './pages/PlayPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { RankingPage } from './pages/RankingPage';
import { ResultsPage } from './pages/ResultsPage';
import { StatsPage } from './pages/StatsPage';

// Rutas de design.md, decisión 10. El router (BrowserRouter) lo pone main.tsx,
// para poder usar MemoryRouter en los tests.
export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="jugar" element={<PlayPage />} />
        <Route path="resultados" element={<ResultsPage />} />
        <Route path="estadisticas" element={<StatsPage />} />
        <Route path="ranking" element={<RankingPage />} />
        <Route path="grupos" element={<GroupsPage />} />
        <Route path="grupos/unirse/:code" element={<JoinGroupPage />} />
        <Route path="grupos/:groupId" element={<GroupPage />} />
        <Route path="cuenta" element={<AccountPage />} />
        <Route path="privacidad" element={<PrivacyPage />} />
        <Route path="creditos" element={<CreditsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
