import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { App } from '../App';
import { AudioProvider } from '../audio/AudioProvider';
import type { AudioEngine } from '../audio/engine';
import { AuthProvider } from '../auth/AuthProvider';
import { GameApiContext } from '../game/gameContext';
import { fakeAuthApi, type FakeAuthApi } from './fakeAuthApi';
import { fakeGameApi, type FakeGameApi } from './fakeGameApi';

/**
 * Renderiza la app completa en una ruta (o una entrada con `state`), con APIs
 * falsas que devuelve para inspeccionarlas.
 */
export function renderApp(
  path: string | { pathname: string; state?: unknown },
  api: FakeAuthApi = fakeAuthApi(),
  game: FakeGameApi = fakeGameApi(),
  audio?: AudioEngine,
): FakeAuthApi {
  const app = (
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
  render(
    <AuthProvider api={api}>
      <GameApiContext value={game}>
        {audio === undefined ? app : <AudioProvider engine={audio}>{app}</AudioProvider>}
      </GameApiContext>
    </AuthProvider>,
  );
  return api;
}
