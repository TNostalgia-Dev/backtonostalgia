import { Route, Routes } from 'react-router';
import { Layout } from './layout/Layout';
import { HomePage } from './pages/HomePage';
import { AccountPage } from './pages/AccountPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlayPage } from './pages/PlayPage';
import { ResultsPage } from './pages/ResultsPage';
import { StatsPage } from './pages/StatsPage';
import { PlaceholderPage } from './pages/PlaceholderPage';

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
        <Route path="cuenta" element={<AccountPage />} />
        <Route path="privacidad" element={<PlaceholderPage title="Privacidad" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
