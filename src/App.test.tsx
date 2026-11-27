import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from './App';

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

const ROUTES = [
  ['/', 'El reto de hoy'],
  ['/jugar', 'Jugar'],
  ['/resultados', 'Resultados'],
  ['/estadisticas', 'Estadísticas'],
  ['/cuenta', 'Tu cuenta'],
  ['/privacidad', 'Privacidad'],
];

describe('App', () => {
  it.each(ROUTES)('%s muestra la pantalla "%s"', (path, title) => {
    renderAt(path);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it.each(ROUTES)('%s tiene el pie con el enlace a Privacidad', (path) => {
    renderAt(path);
    const footer = screen.getByRole('navigation', { name: 'Pie de página' });
    expect(footer).toContainElement(screen.getByRole('link', { name: 'Privacidad' }));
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

  it('el botón Jugar lleva a la partida', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('link', { name: 'Jugar' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Jugar' })).toBeInTheDocument();
  });

  it('el logo vuelve al inicio', async () => {
    renderAt('/cuenta');
    await userEvent.click(screen.getByRole('link', { name: 'Back to Nostalgia: inicio' }));
    expect(screen.getByRole('heading', { level: 1, name: 'El reto de hoy' })).toBeInTheDocument();
  });

  it('una ruta desconocida muestra la página 404', () => {
    renderAt('/no-existe');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Página no encontrada' }),
    ).toBeInTheDocument();
  });

  it('desde la 404 se puede volver al inicio', async () => {
    renderAt('/no-existe');
    await userEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
    expect(screen.getByRole('heading', { level: 1, name: 'El reto de hoy' })).toBeInTheDocument();
  });

  it('la portada explica las rarezas y sus puntos', () => {
    renderAt('/');
    const tiers = screen.getByRole('list', { name: 'Rarezas' });
    expect(tiers).toHaveTextContent('Reliquia');
    expect(tiers).toHaveTextContent('10 puntos');
    expect(tiers).toHaveTextContent('1 punto');
  });
});
