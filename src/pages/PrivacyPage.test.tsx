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

  it('explica el código de cuenta: opcional, cifrado y nunca visible para otros', () => {
    renderApp('/privacidad');
    expect(screen.getByText(/Lo guardamos cifrado/)).toHaveTextContent(
      /nunca\s+se muestra a otros jugadores/,
    );
  });

  it('explica el nombre del ranking: opcional, lo ven los jugadores con nombre, y cómo cambiarlo', () => {
    renderApp('/privacidad');
    const item = screen.getByText(/solo si decides ponértelo/);
    expect(item).toHaveTextContent(/Es opcional/);
    expect(item).toHaveTextContent(
      /Lo ven los jugadores que también tienen nombre, junto a tus puntos y tu posición/,
    );
    expect(item).toHaveTextContent(/cambiarlo o quitarlo cuando quieras desde «Tu cuenta»/);
  });

  it('explica que un nombre retirado por ofensivo se guarda sin relación con ninguna cuenta', () => {
    renderApp('/privacidad');
    expect(screen.getByText(/solo si decides ponértelo/)).toHaveTextContent(
      /Si retiramos un nombre por ofensivo, guardamos ese nombre, sin relación con ninguna cuenta, solo para que nadie lo vuelva a usar/,
    );
  });

  it('el nombre del ranking se borra con la cuenta y con el borrado por inactividad', () => {
    renderApp('/privacidad');
    expect(screen.getByText(/se borran automáticamente cuando pasan 365/)).toHaveTextContent(
      'Tu nombre en el ranking sigue la misma regla.',
    );
    expect(screen.getByText(/se eliminan al momento/)).toHaveTextContent(/tu nombre en el ranking/);
  });

  it('explica los grupos: opcionales, quién ve qué y las expulsiones', () => {
    renderApp('/privacidad');
    const item = screen.getByText(/en los que estás, solo si creas uno o te unes/);
    expect(item).toHaveTextContent(/Son opcionales/);
    expect(item).toHaveTextContent(
      /El nombre del grupo, tu nombre en él, tus puntos y tu posición solo los ven los miembros de ese grupo/,
    );
    expect(item).toHaveTextContent(
      /Tus respuestas del día las ven los demás miembros que ya han terminado el reto de ese día/,
    );
    expect(item).toHaveTextContent(/si te expulsan, guardamos que no puedes volver a entrar/);
  });

  it('los grupos tienen finalidad y plazo, y se borran con la cuenta', () => {
    renderApp('/privacidad');
    expect(screen.getByText(/Para que puedas jugar el reto diario/)).toHaveTextContent(
      /mostrar a los miembros de cada grupo su ranking y sus respuestas del día/,
    );
    expect(screen.getByText(/se borran automáticamente cuando pasan 365/)).toHaveTextContent(
      /Tus grupos también/,
    );
    expect(screen.getByText(/se eliminan al momento/)).toHaveTextContent(/tus grupos/);
  });

  it('muestra la fecha de la última actualización', () => {
    renderApp('/privacidad');
    expect(screen.getByText('Última actualización: 12 de diciembre de 2026.')).toBeInTheDocument();
  });

  it('no trata el email del jugador ni envía emails', () => {
    renderApp('/privacidad');
    const section = (title: string) =>
      screen.getByRole('heading', { level: 2, name: title }).closest('section');
    expect(section('Qué datos tratamos')).not.toHaveTextContent(/Tu email|vincul/i);
    expect(section('Qué datos tratamos')).toHaveTextContent('No te pedimos el email.');
    expect(section('Encargados del tratamiento')).not.toHaveTextContent(/emails?\b/i);
  });

  it('dice dónde se alojan los datos (UE)', () => {
    renderApp('/privacidad');
    expect(screen.getByText(/Unión Europea/)).toBeInTheDocument();
  });

  it('dice cuánto tiempo se guardan los datos con y sin código de cuenta', () => {
    renderApp('/privacidad');
    expect(
      screen.getByText(
        /Si juegas sin código de cuenta, tus datos se borran automáticamente cuando pasan 365 días/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Si has creado un código, se conservan hasta que borres tu cuenta/),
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
