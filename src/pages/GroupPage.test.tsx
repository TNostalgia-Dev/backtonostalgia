import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameFailure } from '../game/gameApi';
import type { MemberQuestion } from '../game/types';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi, type FakeGameOptions } from '../test/fakeGameApi';
import type { FakeGroupSeed, FakeMemberSeed } from '../test/fakeGroups';
import { renderApp } from '../test/renderApp';

const ANSWERS: MemberQuestion[] = [
  {
    position: 1,
    prompt: 'Frutas',
    points: 12,
    answers: [
      { label: 'Kiwi', tier: 'ayer', points: 2 },
      { label: 'Azufaifa', tier: 'reliquia', points: 10 },
    ],
  },
];

const members = (me: FakeMemberSeed): FakeMemberSeed[] => [
  me,
  { nickname: 'Lucía', points: 30, answers: ANSWERS },
  { nickname: 'Marta', points: 10 },
];

const curro = (me: FakeMemberSeed): FakeGroupSeed => ({
  name: 'Curro',
  code: 'ABCDEF',
  members: members(me),
});

const ADMIN: FakeMemberSeed = { nickname: 'El Jefe', me: true, is_admin: true, points: 20 };
const MEMBER: FakeMemberSeed = { nickname: 'Pepe', me: true, points: 20 };

function renderGroup(me: FakeMemberSeed = ADMIN, options: FakeGameOptions = {}) {
  const game = fakeGameApi({ groups: [curro(me)], finishedToday: true, ...options });
  renderApp('/grupos/1', fakeAuthApi(), game);
  return game;
}

const memberList = () => screen.getByRole('list', { name: 'Miembros' });
const rankingRows = async (name = 'Ranking de hoy') =>
  within(await screen.findByRole('list', { name }))
    .getAllByRole('listitem')
    .map((li) => li.textContent);

describe('GroupPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('el título es el nombre del grupo, con su código', async () => {
    renderGroup();
    expect(await screen.findByRole('heading', { level: 1, name: 'Curro' })).toBeInTheDocument();
    expect(screen.getByText('ABC-DEF')).toBeInTheDocument();
  });

  it('"Invitar" sin compartir nativo copia el enlace y avisa', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    renderGroup();
    await user.click(await screen.findByRole('button', { name: 'Invitar' }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/grupos/unirse/ABCDEF`);
    expect(await screen.findByText('Enlace copiado')).toBeInTheDocument();
  });

  it('"Invitar" usa el compartir nativo con el enlace', async () => {
    const user = userEvent.setup();
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share });
    renderGroup();
    await user.click(await screen.findByRole('button', { name: 'Invitar' }));
    expect(share).toHaveBeenCalledWith({
      text: 'Únete a mi grupo «Curro» en Back to Nostalgia:',
      url: `${window.location.origin}/grupos/unirse/ABCDEF`,
    });
  });

  it('muestra el ranking del grupo por periodos', async () => {
    const user = userEvent.setup();
    const game = renderGroup();
    expect(await rankingRows()).toEqual(['1Lucía▾30 pts', '2El Jefe (tú)20 pts', '3Marta▾10 pts']);
    await user.click(screen.getByRole('button', { name: 'Mes' }));
    expect(await rankingRows('Ranking del mes')).toHaveLength(3);
    expect(game.getGroupRanking).toHaveBeenLastCalledWith(1, 'month');
  });

  it('en "Hoy", tocar a un miembro muestra sus respuestas', async () => {
    const user = userEvent.setup();
    const game = renderGroup();
    const list = await screen.findByRole('list', { name: 'Ranking de hoy' });
    await user.click(within(list).getByRole('button', { name: /Lucía/ }));
    expect(await screen.findByText('Azufaifa')).toBeInTheDocument();
    expect(screen.getByText('(Reliquia, 10)')).toBeInTheDocument();
    expect(game.getMemberAnswers).toHaveBeenCalledWith(1, expect.any(Number));

    await user.click(within(list).getByRole('button', { name: /Marta/ }));
    expect(await screen.findByText('Aún no ha terminado el reto de hoy.')).toBeInTheDocument();
  });

  it('sin terminar el reto de hoy, las respuestas siguen ocultas', async () => {
    const user = userEvent.setup();
    renderGroup(ADMIN, { finishedToday: false });
    const list = await screen.findByRole('list', { name: 'Ranking de hoy' });
    await user.click(within(list).getByRole('button', { name: /Lucía/ }));
    expect(
      await screen.findByText('Termina el reto de hoy para ver sus respuestas.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Azufaifa')).not.toBeInTheDocument();
  });

  it('en "Semana" las filas no se despliegan', async () => {
    const user = userEvent.setup();
    renderGroup();
    await screen.findByRole('list', { name: 'Ranking de hoy' });
    await user.click(screen.getByRole('button', { name: 'Semana' }));
    const week = await screen.findByRole('list', { name: 'Ranking de la semana' });
    expect(within(week).queryAllByRole('button')).toHaveLength(0);
  });

  it('cambiar el nombre en el grupo actualiza el ranking y los miembros', async () => {
    const user = userEvent.setup();
    const game = renderGroup();
    const input = await screen.findByLabelText('Tu nombre en el grupo');
    expect(input).toHaveValue('El Jefe');
    await user.clear(input);
    await user.type(input, 'Jefazo');
    await user.click(screen.getByRole('button', { name: 'Guardar nombre' }));

    expect(game.setGroupNickname).toHaveBeenCalledWith(1, 'Jefazo');
    expect(await within(memberList()).findByText('Jefazo')).toBeInTheDocument();
    expect(await rankingRows()).toContain('2Jefazo (tú)20 pts');
  });

  it('un nombre ocupado en el grupo se avisa', async () => {
    const user = userEvent.setup();
    renderGroup();
    const input = await screen.findByLabelText('Tu nombre en el grupo');
    await user.clear(input);
    await user.type(input, 'MARTA');
    await user.click(screen.getByRole('button', { name: 'Guardar nombre' }));
    expect(
      await screen.findByText('Ese nombre ya está cogido en este grupo. Elige otro.'),
    ).toBeInTheDocument();
  });

  it('el administrador expulsa con confirmación', async () => {
    const user = userEvent.setup();
    const game = renderGroup();
    await screen.findByRole('list', { name: 'Ranking de hoy' });
    const marta = within(memberList()).getByText('Marta').closest('li')!;
    await user.click(within(marta).getByRole('button', { name: 'Expulsar' }));
    const dialog = screen.getByRole('alertdialog', { name: '¿Expulsar a Marta?' });
    await user.click(within(dialog).getByRole('button', { name: 'Sí, expulsar' }));

    expect(game.expelMember).toHaveBeenCalledWith(1, expect.any(Number));
    await vi.waitFor(() => {
      expect(within(memberList()).queryByText('Marta')).not.toBeInTheDocument();
    });
    expect(await rankingRows()).not.toContain('3Marta▾10 pts');
  });

  it('cancelar la expulsión no expulsa', async () => {
    const user = userEvent.setup();
    const game = renderGroup();
    await screen.findByRole('list', { name: 'Ranking de hoy' });
    const marta = within(memberList()).getByText('Marta').closest('li')!;
    await user.click(within(marta).getByRole('button', { name: 'Expulsar' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(game.expelMember).not.toHaveBeenCalled();
  });

  it('el administrador cambia el nombre del grupo', async () => {
    const user = userEvent.setup();
    const game = renderGroup();
    await user.click(await screen.findByRole('button', { name: 'Cambiar nombre del grupo' }));
    const input = screen.getByLabelText('Nombre del grupo');
    await user.clear(input);
    await user.type(input, 'Oficina');
    await user.click(screen.getByRole('button', { name: 'Guardar nombre del grupo' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Oficina' })).toBeInTheDocument();
    expect(game.renameGroup).toHaveBeenCalledWith(1, 'Oficina');
  });

  it('un miembro que no administra no ve "Expulsar" ni "Cambiar nombre del grupo"', async () => {
    renderGroup(MEMBER);
    await screen.findByRole('list', { name: 'Ranking de hoy' });
    expect(screen.queryByRole('button', { name: 'Expulsar' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cambiar nombre del grupo' }),
    ).not.toBeInTheDocument();
  });

  it('"Salir del grupo" con confirmación lleva a /grupos sin el grupo', async () => {
    const user = userEvent.setup();
    const game = renderGroup(MEMBER);
    await user.click(await screen.findByRole('button', { name: 'Salir del grupo' }));
    const dialog = screen.getByRole('alertdialog', { name: '¿Salir de Curro?' });
    await user.click(within(dialog).getByRole('button', { name: 'Sí, salir del grupo' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Grupos' })).toBeInTheDocument();
    expect(await screen.findByText('Aún no estás en ningún grupo.')).toBeInTheDocument();
    expect(game.leaveGroup).toHaveBeenCalledWith(1);
  });

  it('quien no es miembro vuelve a /grupos', async () => {
    const game = fakeGameApi({ groups: [{ name: 'Ajeno', members: [{ nickname: 'Otro' }] }] });
    renderApp('/grupos/1', fakeAuthApi(), game);
    expect(await screen.findByRole('heading', { level: 1, name: 'Grupos' })).toBeInTheDocument();
    expect(screen.queryByText('Ajeno')).not.toBeInTheDocument();
  });

  it('sin identidad va a /grupos sin consultar el servidor', async () => {
    const game = fakeGameApi({ groups: [curro(ADMIN)] });
    renderApp('/grupos/1', fakeAuthApi(null), game);
    expect(await screen.findByRole('heading', { level: 1, name: 'Grupos' })).toBeInTheDocument();
    expect(game.getGroup).not.toHaveBeenCalled();
  });

  it('muestra un skeleton al cargar y el error con "Reintentar"', async () => {
    const user = userEvent.setup();
    const game = fakeGameApi({ groups: [curro(ADMIN)], finishedToday: true });
    game.getGroup.mockRejectedValueOnce(new GameFailure('Sin conexión.'));
    renderApp('/grupos/1', fakeAuthApi(), game);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión.');
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Curro' })).toBeInTheDocument();
  });
});
