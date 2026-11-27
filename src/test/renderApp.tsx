import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { App } from '../App';
import { AuthProvider } from '../auth/AuthProvider';
import { fakeAuthApi, type FakeAuthApi } from './fakeAuthApi';

/** Renderiza la app completa en una ruta, con una AuthApi falsa que devuelve para inspeccionarla. */
export function renderApp(path: string, api: FakeAuthApi = fakeAuthApi()): FakeAuthApi {
  render(
    <AuthProvider api={api}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AuthProvider>,
  );
  return api;
}
