import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import type { FakeGroupSeed } from '../test/fakeGroups';
import { renderApp } from '../test/renderApp';

const CURRO: FakeGroupSeed = {
  name: 'Curro',
  code: 'ABCDEF',
  members: [{ nickname: 'El Jefe', is_admin: true }, { nickname: 'Lucía' }],
};

function renderJoin(groups: FakeGroupSeed[] = [CURRO], path = '/grupos/unirse/ABCDEF') {
  const game = fakeGameApi({ groups });
  const auth = renderApp(path, fakeAuthApi(), game);
  return { game, auth };
}

describe('JoinGroupPage', () => {
  it('sin identidad explica la invitación sin consultar el servidor ni crear una identidad', async () => {
    const game = fakeGameApi({ groups: [CURRO] });
    const auth = renderApp('/grupos/unirse/ABCDEF', fakeAuthApi(null), game);
    expect(
      await screen.findByText('Te han invitado a un grupo de Back to Nostalgia.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
    expect(auth.ensurePlayer).not.toHaveBeenCalled();
    expect(game.findGroup).not.toHaveBeenCalled();
  });

  it('"Continuar" crea la identidad y muestra el nombre del grupo', async () => {
    const user = userEvent.setup();
    const game = fakeGameApi({ groups: [CURRO] });
    const auth = renderApp('/grupos/unirse/ABCDEF', fakeAuthApi(null), game);
    await user.click(await screen.findByRole('button', { name: 'Continuar' }));

    expect(await screen.findByText('Curro')).toBeInTheDocument();
    expect(auth.ensurePlayer).toHaveBeenCalledTimes(1);
    expect(game.findGroup).toHaveBeenCalledWith('ABCDEF');
    expect(screen.getByLabelText('Tu nombre en el grupo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar en el grupo' })).toBeInTheDocument();
  });

  it('entrar lleva a la pantalla del grupo, con el jugador entre sus miembros', async () => {
    const user = userEvent.setup();
    const { game } = renderJoin();
    await user.type(await screen.findByLabelText('Tu nombre en el grupo'), 'Marta');
    await user.click(screen.getByRole('button', { name: 'Entrar en el grupo' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Curro' })).toBeInTheDocument();
    expect(game.joinGroup).toHaveBeenCalledWith('ABCDEF', 'Marta');
    const members = screen.getByRole('list', { name: 'Miembros' });
    expect(within(members).getByText('Marta')).toBeInTheDocument();
  });

  it('un nombre corto se avisa sin llamar al servidor', async () => {
    const user = userEvent.setup();
    const { game } = renderJoin();
    await user.type(await screen.findByLabelText('Tu nombre en el grupo'), 'Lu');
    await user.click(screen.getByRole('button', { name: 'Entrar en el grupo' }));
    expect(screen.getByText('El nombre debe tener entre 3 y 20 caracteres.')).toBeInTheDocument();
    expect(game.joinGroup).not.toHaveBeenCalled();
  });

  it('un nombre ocupado en el grupo, sin importar tildes ni mayúsculas, no entra', async () => {
    const user = userEvent.setup();
    const { game } = renderJoin();
    await user.type(await screen.findByLabelText('Tu nombre en el grupo'), 'lucia');
    await user.click(screen.getByRole('button', { name: 'Entrar en el grupo' }));
    expect(
      await screen.findByText('Ese nombre ya está cogido en este grupo. Elige otro.'),
    ).toBeInTheDocument();
    expect(game.groupState.groups[0]!.members).toHaveLength(2);
  });

  it('si ya es miembro va directo al grupo', async () => {
    renderJoin([{ ...CURRO, members: [...CURRO.members, { nickname: 'Marta', me: true }] }]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Curro' })).toBeInTheDocument();
  });

  it.each([
    ['not_found', 'No hay ningún grupo con ese código.'],
    ['banned', 'No puedes entrar en este grupo.'],
    ['full', 'Este grupo está completo.'],
    ['group_limit', 'Ya estás en 5 grupos. Sal de uno para entrar en otro.'],
    ['too_many', 'Has hecho demasiados intentos. Espera un poco y vuelve a probar.'],
  ] as const)('%s: «%s»', async (status, message) => {
    const { game } = renderJoin();
    game.findGroup.mockResolvedValueOnce({ status });
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('link', { name: 'Ir a mis grupos' })).toHaveAttribute(
      'href',
      '/grupos',
    );
  });

  it('un expulsado no puede volver a entrar', async () => {
    renderJoin([{ ...CURRO, banned: true }]);
    expect(await screen.findByRole('alert')).toHaveTextContent('No puedes entrar en este grupo.');
  });

  it('un código mal formado no consulta el servidor', async () => {
    const { game } = renderJoin([CURRO], '/grupos/unirse/ABC');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No hay ningún grupo con ese código.',
    );
    expect(game.findGroup).not.toHaveBeenCalled();
  });
});
