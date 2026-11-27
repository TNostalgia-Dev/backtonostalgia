import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { App } from '../App';
import { AuthProvider } from '../auth/AuthProvider';
import { GameApiContext } from '../game/gameContext';
import { fakeAuthApi, type FakeAuthApi } from './fakeAuthApi';
import { fakeGameApi, type FakeGameApi } from './fakeGameApi';

/** Renderiza la app completa en una ruta, con APIs falsas que devuelve para inspeccionarlas. */
export function renderApp(
  path: string,
  api: FakeAuthApi = fakeAuthApi(),
  game: FakeGameApi = fakeGameApi(),
): FakeAuthApi {
  render(
    <AuthProvider api={api}>
      <GameApiContext value={game}>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </GameApiContext>
    </AuthProvider>,
  );
  return api;
}
