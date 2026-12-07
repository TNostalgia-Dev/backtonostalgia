import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GameFailure } from '../game/gameApi';
import type { ImageCredit } from '../game/types';
import { fakeAuthApi } from '../test/fakeAuthApi';
import { fakeGameApi } from '../test/fakeGameApi';
import { renderApp } from '../test/renderApp';

const CC_BY_SA: ImageCredit = {
  year: 1987,
  text: 'Se inaugura el Museo de Arte.',
  author: 'Ana Pérez',
  license: 'CC BY-SA 4.0',
  license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  page_url: 'https://commons.wikimedia.org/wiki/File:Museo.jpg',
};

const PUBLIC_DOMAIN: ImageCredit = {
  year: 1982,
  text: 'Primer vuelo del avión.',
  author: null,
  license: 'Dominio público',
  license_url: null,
  page_url: 'https://commons.wikimedia.org/wiki/File:Avion.jpg',
};

function renderCredits(credits: (decade: number) => Promise<ImageCredit[]>) {
  const game = fakeGameApi();
  game.getImageCredits.mockImplementation(credits);
  // Sin jugador: los créditos se ven sin haber jugado nunca.
  renderApp('/creditos', fakeAuthApi(), game);
  return game;
}

describe('CreditsPage', () => {
  it('ofrece las décadas de 1800 a 2020 y empieza por la más reciente', async () => {
    const game = renderCredits(() => Promise.resolve([]));
    const select = screen.getByRole('combobox', { name: 'Década' });
    expect(select).toHaveValue('2020');
    const options = within(select).getAllByRole('option');
    expect(options).toHaveLength(23);
    expect(options[0]).toHaveTextContent('2020–2029');
    expect(options.at(-1)).toHaveTextContent('1800–1809');
    expect(await screen.findByText('Los hechos de 2020–2029 aún no tienen fotos.')).toBeVisible();
    expect(game.getImageCredits).toHaveBeenCalledWith(2020);
  });

  it('una foto CC BY-SA muestra el autor, la licencia enlazada y el original', async () => {
    renderCredits((decade) => Promise.resolve(decade === 1980 ? [PUBLIC_DOMAIN, CC_BY_SA] : []));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Década' }), '1980');
    const list = await screen.findByRole('list', { name: 'Fotos de 1980–1989' });
    const [first, second] = within(list).getAllByRole('listitem');
    expect(second).toHaveTextContent('1987 Se inaugura el Museo de Arte.');
    expect(second).toHaveTextContent('Ana Pérez');
    expect(within(second!).getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute(
      'href',
      CC_BY_SA.license_url,
    );
    expect(within(second!).getByRole('link', { name: 'Ver original' })).toHaveAttribute(
      'href',
      CC_BY_SA.page_url,
    );
    expect(first).toHaveTextContent('Dominio público');
    expect(first!.textContent.match(/Dominio público/g)).toHaveLength(1);
    expect(within(first!).queryByRole('link', { name: 'Dominio público' })).not.toBeInTheDocument();
  });

  it('mientras cargan, anuncia «Cargando…»', () => {
    renderCredits(() => new Promise(() => undefined));
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
  });

  it('si fallan, muestra el error y deja reintentar', async () => {
    const game = renderCredits(() =>
      Promise.reject(new GameFailure('No se han podido cargar los créditos. Inténtalo de nuevo.')),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se han podido cargar los créditos.',
    );
    game.getImageCredits.mockResolvedValue([CC_BY_SA]);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText(/Se inaugura el Museo de Arte/)).toBeInTheDocument();
  });
});
