import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthFailure } from '../auth/authApi';
import { FAKE_CODE, anonymousPlayer, fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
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

  describe('tu nombre en el ranking', () => {
    const section = () =>
      screen.getByRole('heading', { name: 'Tu nombre en el ranking' }).parentElement!;
    const field = () => screen.getByRole('textbox', { name: 'Nombre en el ranking' });

    async function save(name: string) {
      const user = userEvent.setup();
      await user.clear(field());
      await user.type(field(), name);
      await user.click(screen.getByRole('button', { name: 'Guardar nombre' }));
    }

    function renderName(
      options: Parameters<typeof fakeGameApi>[0] = {},
      player = anonymousPlayer(),
    ) {
      const game = fakeGameApi(options);
      renderApp('/cuenta', fakeAuthApi(player), game);
      return game;
    }

    it('sin identidad no se ve ni consulta el servidor', async () => {
      const game = fakeGameApi();
      renderApp('/cuenta', fakeAuthApi(null), game);
      await screen.findByText('Aún no has jugado en este navegador.');
      expect(
        screen.queryByRole('heading', { name: 'Tu nombre en el ranking' }),
      ).not.toBeInTheDocument();
      expect(game.getMyProfile).not.toHaveBeenCalled();
    });

    it('sin nombre, invita a elegir uno; al guardarlo lo confirma', async () => {
      const game = renderName();
      expect(
        await screen.findByText(
          'Elige un nombre para aparecer en el ranking y poder verlo. Sin nombre juegas igual.',
        ),
      ).toBeInTheDocument();
      expect(field()).toHaveValue('');
      expect(screen.queryByRole('button', { name: 'Quitar mi nombre' })).not.toBeInTheDocument();

      await save('Lucía');
      expect(await screen.findByText('Tu nombre en el ranking es Lucía.')).toBeInTheDocument();
      expect(game.setUsername).toHaveBeenCalledWith('Lucía');
    });

    it('guarda el nombre sin espacios sobrantes', async () => {
      const game = renderName();
      await screen.findByText(/Elige un nombre/);
      await save('  Lucía   Pérez ');
      expect(
        await screen.findByText('Tu nombre en el ranking es Lucía Pérez.'),
      ).toBeInTheDocument();
      expect(game.setUsername).toHaveBeenCalledWith('Lucía Pérez');
      expect(field()).toHaveValue('Lucía Pérez');
    });

    it.each([
      ['Al', 'El nombre debe tener entre 3 y 20 caracteres.'],
      ['Un nombre larguísimo de más', 'El nombre debe tener entre 3 y 20 caracteres.'],
      ['Lucía<3', 'Usa solo letras, números, espacios, guion, punto o guion bajo.'],
      ['___', 'Usa solo letras, números, espacios, guion, punto o guion bajo.'],
    ])('«%s» no es válido: avisa sin llamar al servidor', async (name, message) => {
      const game = renderName();
      await screen.findByText(/Elige un nombre/);
      await save(name);
      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(field()).toHaveAttribute('aria-invalid', 'true');
      expect(game.setUsername).not.toHaveBeenCalled();
    });

    it('un nombre cogido por otro jugador no se guarda', async () => {
      renderName({ takenNames: ['Dávid'] });
      await screen.findByText(/Elige un nombre/);
      await save('david');
      expect(await screen.findByText('Ese nombre ya está cogido. Elige otro.')).toBeInTheDocument();
      expect(screen.queryByText(/Tu nombre en el ranking es/)).not.toBeInTheDocument();
    });

    it('un nombre reservado no se guarda', async () => {
      const game = renderName();
      game.setUsername.mockResolvedValueOnce({ status: 'reserved' });
      await screen.findByText(/Elige un nombre/);
      await save('Back.To.Nostalgia');
      expect(
        await screen.findByText('Ese nombre no está disponible. Elige otro.'),
      ).toBeInTheDocument();
    });

    it('con nombre, el campo lo muestra y se puede cambiar', async () => {
      renderName({ username: 'Lucía' });
      expect(await screen.findByText('Tu nombre en el ranking es Lucía.')).toBeInTheDocument();
      expect(field()).toHaveValue('Lucía');
      await save('LuciaGamer');
      expect(await screen.findByText('Tu nombre en el ranking es LuciaGamer.')).toBeInTheDocument();
    });

    it('con un nombre no válido, conserva el anterior', async () => {
      renderName({ username: 'Lucía' });
      await screen.findByText('Tu nombre en el ranking es Lucía.');
      await save('Lu');
      expect(
        await screen.findByText('El nombre debe tener entre 3 y 20 caracteres.'),
      ).toBeInTheDocument();
      expect(screen.getByText('Tu nombre en el ranking es Lucía.')).toBeInTheDocument();
    });

    it('demasiados cambios seguidos: lo dice y conserva el nombre', async () => {
      const game = renderName({ username: 'Lucía' });
      game.setUsername.mockResolvedValueOnce({ status: 'too_many' });
      await screen.findByText('Tu nombre en el ranking es Lucía.');
      await save('Lucía Pérez');
      expect(
        await screen.findByText('Has hecho demasiados intentos. Espera un poco y vuelve a probar.'),
      ).toBeInTheDocument();
      expect(screen.getByText('Tu nombre en el ranking es Lucía.')).toBeInTheDocument();
    });

    it('«Quitar mi nombre» pide confirmación; cancelar no quita nada', async () => {
      const user = userEvent.setup();
      const game = renderName({ username: 'Lucía' });
      await user.click(await screen.findByRole('button', { name: 'Quitar mi nombre' }));
      const dialog = screen.getByRole('alertdialog', { name: '¿Quitar tu nombre del ranking?' });
      expect(dialog).toHaveTextContent('Conservas tu racha y tus estadísticas.');
      await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
      expect(game.clearUsername).not.toHaveBeenCalled();
      expect(screen.getByText('Tu nombre en el ranking es Lucía.')).toBeInTheDocument();
    });

    it('al confirmar, quita el nombre y vuelve a ofrecer elegir uno', async () => {
      const user = userEvent.setup();
      const game = renderName({ username: 'Lucía' });
      await user.click(await screen.findByRole('button', { name: 'Quitar mi nombre' }));
      await user.click(screen.getByRole('button', { name: 'Sí, quitar mi nombre' }));
      expect(
        await screen.findByText(
          'Elige un nombre para aparecer en el ranking y poder verlo. Sin nombre juegas igual.',
        ),
      ).toBeInTheDocument();
      expect(game.clearUsername).toHaveBeenCalledOnce();
      expect(field()).toHaveValue('');
      expect(screen.queryByRole('button', { name: 'Quitar mi nombre' })).not.toBeInTheDocument();
    });

    it('sin código de cuenta, avisa de que perder el navegador es perder el nombre', async () => {
      renderName();
      await screen.findByText(/Elige un nombre/);
      expect(section()).toHaveTextContent(
        'Si pierdes este navegador sin haber creado un código de cuenta, pierdes también tu nombre.',
      );
    });

    it('con código de cuenta, no muestra ese aviso', async () => {
      renderName({}, withCode);
      await screen.findByText(/Elige un nombre/);
      expect(section()).not.toHaveTextContent(/pierdes también tu nombre/);
    });

    it('si no se puede cargar el nombre, ofrece reintentar', async () => {
      const user = userEvent.setup();
      const game = fakeGameApi({ username: 'Lucía' });
      game.getMyProfile.mockRejectedValueOnce(new Error('red'));
      renderApp('/cuenta', fakeAuthApi(), game);
      const retry = await within(
        await screen
          .findByRole('heading', { name: 'Tu nombre en el ranking' })
          .then((h) => h.parentElement!),
      ).findByRole('button', { name: 'Reintentar' });
      await user.click(retry);
      expect(await screen.findByText('Tu nombre en el ranking es Lucía.')).toBeInTheDocument();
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
