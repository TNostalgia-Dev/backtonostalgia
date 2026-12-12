import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from './test/renderApp';

function renderAt(path: string) {
  renderApp(path);
}

const ROUTES = [
  ['/', 'El reto de hoy'],
  ['/jugar', 'Jugar'],
  ['/resultados', 'Resultados'],
  ['/estadisticas', 'Estadísticas'],
  ['/ranking', 'Ranking'],
  ['/grupos', 'Grupos'],
  ['/cuenta', 'Tu cuenta'],
  ['/privacidad', 'Privacidad'],
  ['/creditos', 'Créditos'],
];

describe('App', () => {
  it.each(ROUTES)('%s muestra la pantalla "%s"', (path, title) => {
    renderAt(path);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it.each(ROUTES.filter(([path]) => path !== '/jugar'))(
    '%s tiene el pie con el enlace a Privacidad',
    (path) => {
      renderAt(path);
      const footer = screen.getByRole('navigation', { name: 'Pie de página' });
      expect(footer).toContainElement(screen.getByRole('link', { name: 'Privacidad' }));
    },
  );

  it('/jugar no muestra el letrero ni el pie, y sí el interruptor de sonido', () => {
    renderAt('/jugar');
    expect(screen.queryByText('Back to Nostalgia')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pie de página' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Privacidad' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sonido' })).toBeInTheDocument();
  });

  it('/resultados no muestra el letrero, y sí "Inicio", el sonido y el pie', () => {
    renderAt('/resultados');
    expect(screen.queryByText('Back to Nostalgia')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sonido' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Pie de página' })).toBeInTheDocument();
  });

  it('/estadisticas sigue con el letrero', () => {
    renderAt('/estadisticas');
    expect(screen.getByText('Back to Nostalgia')).toBeInTheDocument();
  });
  it.each(ROUTES.filter(([path]) => path !== '/jugar'))(
    '%s tiene el pie con los enlaces a Privacidad y Créditos',
    (path) => {
      renderAt(path);
      const footer = screen.getByRole('navigation', { name: 'Pie de página' });
      expect(footer).toContainElement(screen.getByRole('link', { name: 'Privacidad' }));
      expect(footer).toContainElement(screen.getByRole('link', { name: 'Créditos' }));
    },
  );

  it('el pie lleva a los créditos de las fotos', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('link', { name: 'Créditos' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Créditos' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Década' })).toBeInTheDocument();
  });

  it('el pie lleva al ranking', async () => {
    renderAt('/');
    const footer = screen.getByRole('navigation', { name: 'Pie de página' });
    await userEvent.click(within(footer).getByRole('link', { name: 'Ranking' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument();
  });

  it('el pie lleva a los grupos, después del ranking', async () => {
    renderAt('/');
    const footer = screen.getByRole('navigation', { name: 'Pie de página' });
    const labels = within(footer)
      .getAllByRole('link')
      .map((link) => link.textContent);
    expect(labels.indexOf('Grupos')).toBe(labels.indexOf('Ranking') + 1);
    await userEvent.click(within(footer).getByRole('link', { name: 'Grupos' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Grupos' })).toBeInTheDocument();
  });

  it('el pie lleva a la política de privacidad', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('link', { name: 'Privacidad' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Privacidad' })).toBeInTheDocument();
  });

  it('marca el enlace activo del pie', () => {
    renderAt('/estadisticas');
    expect(screen.getByRole('link', { name: 'Estadísticas' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('la portada explica la lectura de 3 s y el minuto para responder', () => {
    renderAt('/');
    expect(
      screen.getByText(/3 segundos para leer cada una y 1 minuto para responder/),
    ).toBeInTheDocument();
  });

  it('el botón Jugar empieza la primera pregunta sin pantalla intermedia', async () => {
    renderAt('/');
    await userEvent.click(await screen.findByRole('link', { name: 'Jugar' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Frutas' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Empezar' })).not.toBeInTheDocument();
  });

  it('el letrero no es un enlace: pulsarlo no cambia de pantalla', async () => {
    renderAt('/cuenta');
    expect(screen.queryByRole('link', { name: /Back to Nostalgia/ })).not.toBeInTheDocument();
    const sign = screen.getByText('Back to Nostalgia').parentElement;
    if (sign === null) throw new Error('falta el letrero');
    await userEvent.click(sign);
    expect(await screen.findByRole('heading', { level: 1, name: 'Tu cuenta' })).toBeInTheDocument();
  });

  it('el letrero de la cabecera no es una imagen', () => {
    renderAt('/');
    const header = screen.getByRole('banner');
    expect(header.querySelector('img')).toBeNull();
    expect(header).toHaveTextContent('Back to Nostalgia');
    expect(screen.getByText('Back to Nostalgia').parentElement).toHaveTextContent(
      'Back to NostalgiaBacktoNostalgia',
    );
  });

  it('el fondo (cielo, autopista y coche) va en una sola capa oculta al lector de pantalla', () => {
    renderAt('/');
    const scenes = document.querySelectorAll('.scene');
    expect(scenes).toHaveLength(1);
    const scene = scenes[0];
    expect(scene).toHaveAttribute('aria-hidden', 'true');
    for (const layer of ['.starfield', '.neon-road', '.scene-car']) {
      expect(scene?.querySelector(`canvas${layer}`)).not.toBeNull();
    }
  });

  it('una ruta desconocida muestra la página 404', () => {
    renderAt('/no-existe');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Página no encontrada' }),
    ).toBeInTheDocument();
  });

  it('desde la 404 se puede volver al inicio', async () => {
    renderAt('/no-existe');
    await userEvent.click(
      within(screen.getByRole('main')).getByRole('link', { name: 'Volver al inicio' }),
    );
    expect(screen.getByRole('heading', { level: 1, name: 'El reto de hoy' })).toBeInTheDocument();
  });

  it('el botón Inicio de la cabecera lleva a la portada', async () => {
    renderAt('/cuenta');
    const home = within(screen.getByRole('banner')).getByRole('link', {
      name: 'Volver al inicio',
    });
    expect(home).toHaveTextContent('Inicio');
    await userEvent.click(home);
    expect(screen.getByRole('heading', { level: 1, name: 'El reto de hoy' })).toBeInTheDocument();
  });

  it.each([
    '/estadisticas',
    '/ranking',
    '/grupos',
    '/grupos/unirse/ABCDEF',
    '/grupos/1',
    '/privacidad',
    '/no-existe',
  ])('%s muestra el botón Inicio en la cabecera', (path) => {
    renderAt(path);
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Volver al inicio' }),
    ).toBeInTheDocument();
  });

  it.each(['/', '/jugar'])('%s no muestra el botón Inicio en la cabecera', (path) => {
    renderAt(path);
    expect(
      within(screen.getByRole('banner')).queryByRole('link', { name: 'Volver al inicio' }),
    ).not.toBeInTheDocument();
  });

  it('la portada explica las rarezas y sus puntos', () => {
    renderAt('/');
    const tiers = screen.getByRole('list', { name: 'Rarezas' });
    expect(tiers).toHaveTextContent('Reliquia');
    expect(tiers).toHaveTextContent('10 puntos');
    expect(tiers).toHaveTextContent('1 punto');
  });
});
