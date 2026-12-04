import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { privacyHasPlaceholders } from '../content/privacy';
import { renderApp } from '../test/renderApp';

describe('PrivacyPage', () => {
  // Apartados exigidos por el spec privacy-compliance.
  it.each([
    'Responsable',
    'Qué datos tratamos',
    'Para qué los usamos',
    'Base legal',
    'Cuánto tiempo los guardamos',
    'Encargados del tratamiento',
    'Tus derechos',
  ])('tiene el apartado "%s"', (title) => {
    renderApp('/privacidad');
    expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
  });

  it('explica que el email no se muestra a otros jugadores', () => {
    renderApp('/privacidad');
    expect(screen.getByText(/Nunca se muestra a otros jugadores/)).toBeInTheDocument();
  });

  it('dice dónde se alojan los datos (UE)', () => {
    renderApp('/privacidad');
    expect(screen.getByText(/Unión Europea/)).toBeInTheDocument();
  });

  it('dice cuánto tiempo se guardan los datos con y sin email', () => {
    renderApp('/privacidad');
    expect(
      screen.getByText(
        /Si juegas sin email, tus datos se borran automáticamente cuando pasan 365 días/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Si has vinculado un email, se conservan mientras mantengas tu cuenta/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Los registros técnicos de los proveedores/)).toBeInTheDocument();
  });

  it('explica cómo borrar los datos y dónde reclamar', () => {
    renderApp('/privacidad');
    expect(screen.getAllByText(/Borrar mis datos/).length).toBeGreaterThan(0);
    expect(screen.getByText(/aepd\.es/)).toBeInTheDocument();
  });

  // Sin '/jugar' ni '/resultados': sin partida (o sin pasar por la portada)
  // redirigen a '/', que ya está en la lista.
  it.each(['/', '/estadisticas', '/cuenta', '/no-existe'])(
    'se llega desde el pie de %s',
    async (path) => {
      renderApp(path);
      await userEvent.click(screen.getByRole('link', { name: 'Privacidad' }));
      expect(screen.getByRole('heading', { level: 2, name: 'Tus derechos' })).toBeInTheDocument();
    },
  );
});

describe('privacyHasPlaceholders', () => {
  it('los datos actuales son de ejemplo y se detectan como pendientes', () => {
    expect(privacyHasPlaceholders()).toBe(true);
  });

  it('detecta los datos del responsable sin rellenar o de ejemplo', () => {
    expect(privacyHasPlaceholders({ name: '[Nombre]', contactEmail: 'a@b.es' })).toBe(true);
    expect(privacyHasPlaceholders({ name: 'Ana', contactEmail: '[email]' })).toBe(true);
    expect(privacyHasPlaceholders({ name: 'Ana', contactEmail: 'ana@example.com' })).toBe(true);
    expect(privacyHasPlaceholders({ name: 'Responsable de ejemplo', contactEmail: 'a@b.es' })).toBe(
      true,
    );
    expect(privacyHasPlaceholders({ name: 'Ana Pérez', contactEmail: 'ana@correo.es' })).toBe(
      false,
    );
  });
});
