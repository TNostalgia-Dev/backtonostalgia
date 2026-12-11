import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthFailure } from '../auth/authApi';
import { FAKE_CODE, anonymousPlayer, fakeAuthApi } from '../test/fakeAuthApi';
import { renderApp } from '../test/renderApp';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

const withCode = { id: 'u1', hasCode: true };

describe('AccountPage', () => {
  it('explica que se juega sin código de cuenta', async () => {
    renderApp('/cuenta');
    expect(await screen.findByText(/Juegas sin código de cuenta/)).toBeInTheDocument();
  });

  describe('sin identidad en este navegador', () => {
    it('no ofrece crear un código ni borrar datos, pero sí entrar con uno', async () => {
      const api = renderApp('/cuenta', fakeAuthApi(null));
      expect(await screen.findByText('Aún no has jugado en este navegador.')).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Crear código de cuenta' }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Borrar mis datos' })).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { name: '¿Ya tienes código?' })).toBeInTheDocument();
      expect(api.ensurePlayer).not.toHaveBeenCalled();
    });
  });

  describe('crear el código', () => {
    it('muestra el código una vez, con el aviso, y la cuenta pasa a tener código', async () => {
      const api = renderApp('/cuenta');
      await userEvent.click(await screen.findByRole('button', { name: 'Crear código de cuenta' }));

      expect(api.createAccountCode).toHaveBeenCalledOnce();
      expect(await screen.findByText(FAKE_CODE)).toBeInTheDocument();
      expect(
        screen.getByText(/no podremos volver a enseñártelo ni recuperarlo/),
      ).toBeInTheDocument();
      expect(screen.getByText(/Tu cuenta tiene código/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Generar código nuevo' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: '¿Ya tienes código?' })).not.toBeInTheDocument();
    });

    it('copia el código y lo confirma', async () => {
      const writeText = vi.fn(() => Promise.resolve());
      vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
      renderApp('/cuenta');
      await userEvent.click(await screen.findByRole('button', { name: 'Crear código de cuenta' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Copiar' }));

      expect(writeText).toHaveBeenCalledWith(FAKE_CODE);
      expect(await screen.findByRole('status')).toHaveTextContent('Copiado');
    });

    it('si no puede copiar, pide apuntarlo a mano', async () => {
      const writeText = vi.fn(() => Promise.reject(new Error('sin permiso')));
      vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
      renderApp('/cuenta');
      await userEvent.click(await screen.findByRole('button', { name: 'Crear código de cuenta' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Copiar' }));

      expect(await screen.findByRole('status')).toHaveTextContent('apúntalo a mano');
    });

    it('si se cierra la sesión al crearlo, dice cómo volver a entrar', async () => {
      const api = fakeAuthApi();
      api.createAccountCode.mockResolvedValueOnce({ code: FAKE_CODE, player: null });
      renderApp('/cuenta', api);
      await userEvent.click(await screen.findByRole('button', { name: 'Crear código de cuenta' }));

      expect(await screen.findByText(FAKE_CODE)).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Escribe el código en «¿Ya tienes código?»',
      );
      expect(screen.getByRole('heading', { name: '¿Ya tienes código?' })).toBeInTheDocument();
    });

    it('muestra los errores del servidor', async () => {
      const api = fakeAuthApi();
      api.createAccountCode.mockRejectedValueOnce(
        new AuthFailure('Has hecho demasiados intentos. Espera un poco y vuelve a probar.'),
      );
      renderApp('/cuenta', api);
      await userEvent.click(await screen.findByRole('button', { name: 'Crear código de cuenta' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('demasiados intentos');
      expect(screen.getByRole('button', { name: 'Crear código de cuenta' })).toBeEnabled();
    });

    it('usa un mensaje genérico para errores inesperados', async () => {
      const api = fakeAuthApi();
      api.createAccountCode.mockRejectedValueOnce(new Error('fallo de red'));
      renderApp('/cuenta', api);
      await userEvent.click(await screen.findByRole('button', { name: 'Crear código de cuenta' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No se ha podido completar. Inténtalo de nuevo.',
      );
    });
  });

  describe('cuenta con código', () => {
    it('no enseña el código y ofrece generar uno nuevo', async () => {
      renderApp('/cuenta', fakeAuthApi(withCode));
      expect(await screen.findByText(/Tu cuenta tiene código/)).toBeInTheDocument();
      expect(screen.queryByText(FAKE_CODE)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Generar código nuevo' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: '¿Ya tienes código?' })).not.toBeInTheDocument();
    });

    it('pide confirmación antes de generar uno nuevo', async () => {
      const api = renderApp('/cuenta', fakeAuthApi(withCode));
      await userEvent.click(await screen.findByRole('button', { name: 'Generar código nuevo' }));

      const dialog = screen.getByRole('alertdialog', { name: '¿Generar un código nuevo?' });
      expect(dialog).toHaveAccessibleDescription(/los demás dispositivos perderán el acceso/);
      await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(api.createAccountCode).not.toHaveBeenCalled();
    });

    it('al confirmar, muestra el código nuevo', async () => {
      const api = fakeAuthApi(withCode);
      api.setNextCode('ZZZZ-YYYY-XXXX-WWWW');
      renderApp('/cuenta', api);
      await userEvent.click(await screen.findByRole('button', { name: 'Generar código nuevo' }));
      await userEvent.click(screen.getByRole('button', { name: 'Sí, generar código nuevo' }));

      expect(await screen.findByText('ZZZZ-YYYY-XXXX-WWWW')).toBeInTheDocument();
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(screen.getByText(/Tu cuenta tiene código/)).toBeInTheDocument();
    });

    it('si hay que esperar, lo dice y su código sigue valiendo', async () => {
      const api = fakeAuthApi(withCode);
      api.createAccountCode.mockRejectedValueOnce(
        new AuthFailure('Has hecho demasiados intentos. Espera un poco y vuelve a probar.'),
      );
      renderApp('/cuenta', api);
      await userEvent.click(await screen.findByRole('button', { name: 'Generar código nuevo' }));
      await userEvent.click(screen.getByRole('button', { name: 'Sí, generar código nuevo' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('demasiados intentos');
      expect(screen.getByText(/Tu cuenta tiene código/)).toBeInTheDocument();
    });
  });

  describe('entrar con un código', () => {
    it('avisa de que se pierde el progreso sin código de este dispositivo', async () => {
      renderApp('/cuenta');
      expect(
        await screen.findByText(
          /el progreso que tengas en este dispositivo sin código no se conservará/,
        ),
      ).toBeInTheDocument();
    });

    it('entra en la cuenta del código aunque se escriba en minúsculas y sin guiones', async () => {
      const api = fakeAuthApi(null);
      api.addCode(FAKE_CODE, withCode);
      renderApp('/cuenta', api);
      await userEvent.type(await screen.findByLabelText('Código de cuenta'), 'k3p7qx2m9abcdefg');
      await userEvent.click(screen.getByRole('button', { name: 'Entrar con el código' }));

      expect(api.signInWithCode).toHaveBeenCalledWith('k3p7qx2m9abcdefg');
      expect(await screen.findByText(/Tu cuenta tiene código/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Borrar mis datos' })).toBeInTheDocument();
    });

    it('un código incorrecto lo dice y no cambia la identidad', async () => {
      const api = renderApp('/cuenta');
      await userEvent.type(await screen.findByLabelText('Código de cuenta'), '0000-0000-0000-0000');
      await userEvent.click(screen.getByRole('button', { name: 'Entrar con el código' }));

      expect(await screen.findByLabelText('Código de cuenta')).toHaveAccessibleDescription(
        'Ese código no es válido.',
      );
      expect(screen.getByText(/Juegas sin código de cuenta/)).toBeInTheDocument();
      expect(api.ensurePlayer).not.toHaveBeenCalled();
    });
  });

  describe('borrar mis datos', () => {
    it('pide confirmación antes de borrar', async () => {
      const api = renderApp('/cuenta');
      await userEvent.click(await screen.findByRole('button', { name: 'Borrar mis datos' }));

      const dialog = screen.getByRole('alertdialog', { name: '¿Borrar todos tus datos?' });
      expect(dialog).toHaveAccessibleDescription(/tu código de cuenta.*No se puede deshacer/);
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

    it('el código de una cuenta borrada deja de servir', async () => {
      const api = fakeAuthApi(withCode);
      api.addCode(FAKE_CODE, withCode);
      await api.deleteAccount();

      await expect(api.signInWithCode(FAKE_CODE)).rejects.toThrow('Ese código no es válido.');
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
      expect(await screen.findByText(/Juegas sin código de cuenta/)).toBeInTheDocument();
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

    it('actualiza la cuenta cuando cambia la sesión', async () => {
      const api = fakeAuthApi();
      renderApp('/cuenta', api);
      await screen.findByText(/Juegas sin código de cuenta/);

      const listener = api.onPlayerChange.mock.calls[0]?.[0];
      listener?.({ id: 'anon-1', hasCode: true });
      expect(await screen.findByText(/Tu cuenta tiene código/)).toBeInTheDocument();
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
