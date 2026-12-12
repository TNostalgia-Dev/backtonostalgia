import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GameFailure } from '../game/gameApi';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import type { FakeGroupSeed } from '../test/fakeGroups';
import { renderApp } from '../test/renderApp';

const filler = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ nickname: `Jugador ${String(i + 1)}` }));

const CURRO: FakeGroupSeed = {
  name: 'Curro',
  members: [{ nickname: 'El Jefe', me: true, is_admin: true }, { nickname: 'Lucía' }],
};
const FAMILIA: FakeGroupSeed = {
  name: 'Familia',
  members: [
    { nickname: 'Papá', is_admin: true },
    { nickname: 'David', me: true },
  ],
};

function renderGroups(groups: FakeGroupSeed[] = []) {
  const game = fakeGameApi({ groups });
  const auth = renderApp('/grupos', fakeAuthApi(), game);
  return { game, auth };
}

describe('GroupsPage', () => {
  it('lista los grupos con sus miembros y el nombre del jugador en cada uno', async () => {
    renderGroups([CURRO, FAMILIA]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Grupos' })).toBeInTheDocument();
    const list = await screen.findByRole('list', { name: 'Tus grupos' });
    const items = within(list).getAllByRole('link');
    expect(items.map((item) => item.textContent)).toEqual([
      'Curro2 miembros · Eres «El Jefe» · Administras',
      'Familia2 miembros · Eres «David»',
    ]);
    expect(items[0]).toHaveAttribute('href', '/grupos/1');
    expect(screen.getByRole('button', { name: 'Crear grupo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unirse a un grupo' })).toBeInTheDocument();
  });

  it('sin grupos lo dice y ofrece crear y unirse', async () => {
    renderGroups();
    expect(await screen.findByText('Aún no estás en ningún grupo.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear grupo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unirse a un grupo' })).toBeInTheDocument();
  });

  it('sin identidad solo ofrece unirse, sin consultar el servidor ni crear una identidad', async () => {
    const game = fakeGameApi();
    const auth = renderApp('/grupos', fakeAuthApi(null), game);
    expect(await screen.findByRole('button', { name: 'Unirse a un grupo' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Crear grupo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Tus grupos' })).not.toBeInTheDocument();
    expect(game.getMyGroups).not.toHaveBeenCalled();
    expect(auth.ensurePlayer).not.toHaveBeenCalled();
  });

  it('crear un grupo lleva a su pantalla con el código y "Invitar"', async () => {
    const user = userEvent.setup();
    const { game } = renderGroups();
    await user.click(await screen.findByRole('button', { name: 'Crear grupo' }));
    await user.type(screen.getByLabelText('Nombre del grupo'), 'Curro');
    await user.type(screen.getByLabelText('Tu nombre en el grupo'), 'El Jefe');
    await user.click(screen.getByRole('button', { name: 'Crear grupo' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Curro' })).toBeInTheDocument();
    expect(game.createGroup).toHaveBeenCalledWith('Curro', 'El Jefe');
    expect(screen.getByText('AAA-AAA')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Invitar' })).toBeInTheDocument();
    const members = screen.getByRole('list', { name: 'Miembros' });
    expect(within(members).getByText('El Jefe')).toBeInTheDocument();
  });

  it('un nombre de grupo no válido se avisa sin llamar al servidor', async () => {
    const user = userEvent.setup();
    const { game } = renderGroups();
    await user.click(await screen.findByRole('button', { name: 'Crear grupo' }));
    await user.type(screen.getByLabelText('Nombre del grupo'), 'C');
    await user.type(screen.getByLabelText('Tu nombre en el grupo'), 'El Jefe');
    await user.click(screen.getByRole('button', { name: 'Crear grupo' }));

    expect(
      screen.getByText('El nombre del grupo debe tener entre 3 y 30 caracteres.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre del grupo')).toHaveAttribute('aria-invalid', 'true');
    expect(game.createGroup).not.toHaveBeenCalled();
  });

  it('el sexto grupo muestra el límite y no se crea', async () => {
    const user = userEvent.setup();
    const five = ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco'].map((name) => ({
      name,
      members: [{ nickname: 'Yo mismo', me: true, is_admin: true }],
    }));
    const { game } = renderGroups(five);
    await user.click(await screen.findByRole('button', { name: 'Crear grupo' }));
    await user.type(screen.getByLabelText('Nombre del grupo'), 'Seis');
    await user.type(screen.getByLabelText('Tu nombre en el grupo'), 'Yo mismo');
    await user.click(screen.getByRole('button', { name: 'Crear grupo' }));

    expect(
      await screen.findByText('Ya estás en 5 grupos. Sal de uno para entrar en otro.'),
    ).toBeInTheDocument();
    expect(game.groupState.groups).toHaveLength(5);
  });

  it('"Unirse a un grupo" formatea el código y lleva a la invitación', async () => {
    const user = userEvent.setup();
    renderGroups([{ name: 'Curro', code: 'ABCDEF', members: filler(2) }]);
    await user.click(await screen.findByRole('button', { name: 'Unirse a un grupo' }));
    const input = screen.getByLabelText('Código del grupo');
    await user.type(input, 'abc def');
    expect(input).toHaveValue('ABC-DEF');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    // /grupos/unirse/ABCDEF busca el grupo y pide el nombre.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Unirse a un grupo' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Curro')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar en el grupo' })).toBeInTheDocument();
  });

  it('un código incompleto se avisa sin salir de la pantalla', async () => {
    const user = userEvent.setup();
    const { game } = renderGroups();
    await user.click(await screen.findByRole('button', { name: 'Unirse a un grupo' }));
    await user.type(screen.getByLabelText('Código del grupo'), 'abc');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('No hay ningún grupo con ese código.')).toBeInTheDocument();
    expect(game.findGroup).not.toHaveBeenCalled();
  });

  it('si falla la carga muestra el error y "Reintentar"', async () => {
    const user = userEvent.setup();
    const game = fakeGameApi({ groups: [CURRO] });
    game.getMyGroups.mockRejectedValueOnce(new GameFailure('Sin conexión.'));
    renderApp('/grupos', fakeAuthApi(), game);
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión.');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('list', { name: 'Tus grupos' })).toBeInTheDocument();
    expect(game.getMyGroups).toHaveBeenCalledTimes(2);
  });
});
