import { screen } from '@testing-library/react';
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

  it('el logo vuelve al inicio', async () => {
    renderAt('/cuenta');
    await userEvent.click(screen.getByRole('link', { name: 'Back to Nostalgia: inicio' }));
    expect(screen.getByRole('heading', { level: 1, name: 'El reto de hoy' })).toBeInTheDocument();
  });

  it('el letrero de la cabecera no es una imagen', () => {
    renderAt('/');
    const sign = screen.getByRole('link', { name: 'Back to Nostalgia: inicio' });
    expect(sign.querySelector('img')).toBeNull();
    expect(sign).toHaveTextContent('BacktoNostalgia');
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
