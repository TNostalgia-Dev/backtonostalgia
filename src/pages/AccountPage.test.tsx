import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthFailure } from '../auth/authApi';
import { anonymousPlayer, fakeAuthApi } from '../test/fakeAuthApi';
import { renderApp } from '../test/renderApp';

afterEach(() => {
  localStorage.clear();
});

describe('AccountPage', () => {
  it('explica que se juega sin cuenta', async () => {
    renderApp('/cuenta');
    expect(await screen.findByText(/Juegas sin cuenta/)).toBeInTheDocument();
  });

  it('muestra el email vinculado y no ofrece vincular otro', async () => {
    renderApp(
      '/cuenta',
      fakeAuthApi({ id: 'u1', email: 'ana@example.com', pendingEmail: null, isAnonymous: false }),
    );
    expect(await screen.findByText('ana@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Vincular email' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Entrar con tu email' })).not.toBeInTheDocument();
  });

  describe('sin identidad en este navegador', () => {
    it('dice que aún no ha jugado aquí y no ofrece borrar datos', async () => {
      const api = renderApp('/cuenta', fakeAuthApi(null));
      expect(await screen.findByText('Aún no has jugado en este navegador.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Borrar mis datos' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Vincular email' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Entrar con tu email' })).toBeInTheDocument();
      expect(api.ensurePlayer).not.toHaveBeenCalled();
    });

    it('vincular un email crea antes la identidad anónima', async () => {
      const api = renderApp('/cuenta', fakeAuthApi(null));
      await userEvent.type(await screen.findByLabelText('Tu email'), 'ana@example.com');
      await userEvent.click(screen.getByRole('button', { name: 'Vincular email' }));

      expect(await screen.findByRole('status')).toHaveTextContent('ana@example.com');
      expect(api.ensurePlayer).toHaveBeenCalledOnce();
      expect(api.ensurePlayer.mock.invocationCallOrder[0]).toBeLessThan(
        api.linkEmail.mock.invocationCallOrder[0] ?? 0,
      );
      expect(screen.getByRole('button', { name: 'Borrar mis datos' })).toBeInTheDocument();
    });
  });

  describe('vincular email', () => {
    it('envía el enlace y muestra el email pendiente de confirmar', async () => {
      const api = renderApp('/cuenta');
      await userEvent.type(await screen.findByLabelText('Tu email'), '  ana@example.com ');
      await userEvent.click(screen.getByRole('button', { name: 'Vincular email' }));

      expect(api.linkEmail).toHaveBeenCalledWith('ana@example.com');
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Te hemos enviado un enlace a ana@example.com. Ábrelo en este mismo navegador',
      );
      expect(screen.getByText(/Falta confirmar/)).toHaveTextContent('ana@example.com');
    });

    it('si el servidor aún no puede enviar emails, lo dice sin bloquear el juego', async () => {
      const api = fakeAuthApi();
      api.linkEmail.mockRejectedValueOnce(
        new AuthFailure(
          'Vincular el email aún no está disponible. Puedes seguir jugando sin cuenta.',
        ),
      );
      renderApp('/cuenta', api);
      await userEvent.type(await screen.findByLabelText('Tu email'), 'ana@example.com');
      await userEvent.click(screen.getByRole('button', { name: 'Vincular email' }));

      expect(
        await screen.findByText(
          'Vincular el email aún no está disponible. Puedes seguir jugando sin cuenta.',
        ),
      ).toBeInTheDocument();
    });

    it('rechaza un email no válido sin llamar al servidor', async () => {
      const api = renderApp('/cuenta');
      await userEvent.type(await screen.findByLabelText('Tu email'), 'ana@');
      await userEvent.click(screen.getByRole('button', { name: 'Vincular email' }));

      expect(api.linkEmail).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Tu email')).toHaveAccessibleDescription(
        'Escribe un email válido.',
      );
    });

    it('muestra el error del servidor', async () => {
      const api = fakeAuthApi();
      api.linkEmail.mockRejectedValueOnce(
        new AuthFailure('Ese email ya está vinculado a otra cuenta.'),
      );
      renderApp('/cuenta', api);
      await userEvent.type(await screen.findByLabelText('Tu email'), 'ana@example.com');
      await userEvent.click(screen.getByRole('button', { name: 'Vincular email' }));

      expect(
        await screen.findByText('Ese email ya está vinculado a otra cuenta.'),
      ).toBeInTheDocument();
    });

    it('usa un mensaje genérico para errores inesperados', async () => {
      const api = fakeAuthApi();
      api.linkEmail.mockRejectedValueOnce(new Error('fallo de red'));
      renderApp('/cuenta', api);
      await userEvent.type(await screen.findByLabelText('Tu email'), 'ana@example.com');
      await userEvent.click(screen.getByRole('button', { name: 'Vincular email' }));

      expect(
        await screen.findByText('No se ha podido completar. Inténtalo de nuevo.'),
      ).toBeInTheDocument();
    });
  });

  describe('entrar desde otro dispositivo', () => {
    it('avisa de que se pierde el progreso anónimo de este dispositivo', async () => {
      renderApp('/cuenta');
      expect(
        await screen.findByText(
          /el progreso que tengas en este dispositivo sin cuenta no se conservará/,
        ),
      ).toBeInTheDocument();
    });

    it('envía el enlace mágico', async () => {
      const api = renderApp('/cuenta');
      await userEvent.type(await screen.findByLabelText('Email de tu cuenta'), 'ana@example.com');
      await userEvent.click(screen.getByRole('button', { name: 'Entrar con tu email' }));

      expect(api.signInWithEmail).toHaveBeenCalledWith('ana@example.com');
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Ábrelo en este mismo navegador para entrar',
      );
    });
  });

  describe('borrar mis datos', () => {
    it('pide confirmación antes de borrar', async () => {
      const api = renderApp('/cuenta');
      await userEvent.click(await screen.findByRole('button', { name: 'Borrar mis datos' }));

      const dialog = screen.getByRole('alertdialog', { name: '¿Borrar todos tus datos?' });
      expect(dialog).toHaveAccessibleDescription(/No se puede deshacer/);
      expect(api.deleteAccount).not.toHaveBeenCalled();

      await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(api.deleteAccount).not.toHaveBeenCalled();
    });

    it('vuelve al estado de primera visita: sin identidad, datos locales borrados y portada', async () => {
      localStorage.setItem('bn:audio', '{"effects":false}');
      localStorage.setItem('otra-app', 'se queda');
      const api = renderApp('/cuenta', fakeAuthApi(anonymousPlayer('anon-1')));

      await userEvent.click(await screen.findByRole('button', { name: 'Borrar mis datos' }));
      await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar mis datos' }));

      expect(api.deleteAccount).toHaveBeenCalledOnce();
      expect(
        await screen.findByRole('heading', { level: 1, name: 'El reto de hoy' }),
      ).toBeInTheDocument();
      expect(localStorage.getItem('bn:audio')).toBeNull();
      expect(localStorage.getItem('otra-app')).toBe('se queda');
      expect(api.ensurePlayer).not.toHaveBeenCalled();
      // Sin identidad, la portada vuelve a ofrecer "Jugar" sin consultar el día.
      expect(screen.getByRole('link', { name: 'Jugar' })).toBeInTheDocument();
    });

    it('si falla, lo dice y deja volver a intentarlo', async () => {
      const api = fakeAuthApi();
      api.deleteAccount.mockRejectedValueOnce(
        new AuthFailure('No se han podido borrar tus datos. Inténtalo de nuevo.'),
      );
      renderApp('/cuenta', api);

      await userEvent.click(await screen.findByRole('button', { name: 'Borrar mis datos' }));
      await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar mis datos' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No se han podido borrar tus datos',
      );
      expect(screen.getByRole('button', { name: 'Sí, borrar mis datos' })).toBeEnabled();
    });
  });

  describe('estado de la sesión', () => {
    it('muestra "Cargando…" mientras recupera la sesión', () => {
      const api = fakeAuthApi();
      api.restorePlayer.mockReturnValueOnce(new Promise(() => undefined));
      renderApp('/cuenta', api);
      expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
    });

    it('si no puede conectar, permite reintentar', async () => {
      const api = fakeAuthApi();
      api.restorePlayer.mockRejectedValueOnce(new Error('sin red'));
      renderApp('/cuenta', api);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No se ha podido conectar con el juego.',
      );
      await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
      expect(await screen.findByText(/Juegas sin cuenta/)).toBeInTheDocument();
      expect(api.restorePlayer).toHaveBeenCalledTimes(2);
    });

    it('muestra el mensaje de un fallo de autenticación conocido', async () => {
      const api = fakeAuthApi();
      api.restorePlayer.mockRejectedValueOnce(
        new AuthFailure('Has hecho demasiados intentos. Espera un poco y vuelve a probar.'),
      );
      renderApp('/cuenta', api);
      expect(await screen.findByRole('alert')).toHaveTextContent('demasiados intentos');
    });

    it('actualiza la cuenta cuando cambia la sesión (al volver del enlace del email)', async () => {
      const api = fakeAuthApi();
      renderApp('/cuenta', api);
      await screen.findByText(/Juegas sin cuenta/);

      const listener = api.onPlayerChange.mock.calls[0]?.[0];
      listener?.({
        id: 'anon-1',
        email: 'ana@example.com',
        pendingEmail: null,
        isAnonymous: false,
      });
      expect(await screen.findByText('ana@example.com')).toBeInTheDocument();

      listener?.(null);
      expect(screen.getByText('ana@example.com')).toBeInTheDocument();
    });
  });
});

describe('useAuth', () => {
  it('falla fuera de un AuthProvider', async () => {
    const { useAuth } = await import('../auth/authContext');
    const { renderHook } = await import('@testing-library/react');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderHook(() => useAuth())).toThrow('useAuth necesita un <AuthProvider>');
  });
});
