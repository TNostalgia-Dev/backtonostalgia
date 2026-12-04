import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { anonymousPlayer, fakeAuthApi } from '../test/fakeAuthApi';
import { AuthFailure } from './authApi';
import { AuthProvider } from './AuthProvider';
import { useAuth, type AuthState } from './authContext';

/** Muestra el estado del contexto y lo expone para llamar a sus acciones. */
function Probe({ onState }: { onState: (state: AuthState) => void }) {
  const auth = useAuth();
  onState(auth);
  return (
    <p>
      {auth.status}:{auth.player?.id ?? 'sin identidad'}:{auth.error ?? ''}
    </p>
  );
}

function setup(api: ReturnType<typeof fakeAuthApi>) {
  let state: AuthState | undefined;
  render(
    <AuthProvider api={api}>
      <Probe
        onState={(current) => {
          state = current;
        }}
      />
    </AuthProvider>,
  );
  return () => {
    if (state === undefined) throw new Error('sin estado');
    return state;
  };
}

describe('AuthProvider', () => {
  it('sin sesión guardada queda listo sin identidad y sin crear ninguna', async () => {
    const api = fakeAuthApi(null);
    setup(api);

    expect(await screen.findByText('ready:sin identidad:')).toBeInTheDocument();
    expect(api.restorePlayer).toHaveBeenCalled();
    expect(api.ensurePlayer).not.toHaveBeenCalled();
  });

  it('recupera la identidad guardada', async () => {
    setup(fakeAuthApi(anonymousPlayer('anon-guardada')));
    expect(await screen.findByText('ready:anon-guardada:')).toBeInTheDocument();
  });

  it('ensurePlayer crea la identidad y la guarda en el estado', async () => {
    const api = fakeAuthApi(null);
    const state = setup(api);
    await screen.findByText('ready:sin identidad:');

    await act(async () => {
      await state().ensurePlayer();
    });

    expect(api.ensurePlayer).toHaveBeenCalledTimes(1);
    expect(screen.getByText('ready:anon-new-1:')).toBeInTheDocument();
  });

  it('si no se puede crear la identidad, muestra el error y Reintentar vuelve a crearla', async () => {
    const api = fakeAuthApi(null);
    api.ensurePlayer.mockRejectedValueOnce(new AuthFailure('Sin conexión'));
    const state = setup(api);
    await screen.findByText('ready:sin identidad:');

    await act(async () => {
      await state()
        .ensurePlayer()
        .catch(() => undefined);
    });
    expect(screen.getByText('error:sin identidad:Sin conexión')).toBeInTheDocument();

    act(() => {
      state().retry();
    });
    expect(await screen.findByText('ready:anon-new-1:')).toBeInTheDocument();
    expect(api.ensurePlayer).toHaveBeenCalledTimes(2);
  });

  it('setPlayer(null) deja el navegador sin identidad y Reintentar no la recrea', async () => {
    const api = fakeAuthApi(null);
    const state = setup(api);
    await screen.findByText('ready:sin identidad:');
    await act(async () => {
      await state().ensurePlayer();
    });
    await act(async () => {
      await api.deleteAccount();
      state().setPlayer(null);
    });
    expect(screen.getByText('ready:sin identidad:')).toBeInTheDocument();

    act(() => {
      state().retry();
    });
    expect(await screen.findByText('ready:sin identidad:')).toBeInTheDocument();
    expect(api.ensurePlayer).toHaveBeenCalledTimes(1);
  });
});
