import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PRIVACY_CONTROLLER, privacyHasPlaceholders } from '../content/privacy';
import { renderApp } from '../test/renderApp';

const section = (title: string) =>
  screen.getByRole('heading', { level: 2, name: title }).closest('section');

describe('PrivacyPage', () => {
  it('tiene los once apartados de la spec privacy-compliance, en orden', () => {
    renderApp('/privacidad');
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Quiénes somos',
      'Qué datos tratamos',
      'Para qué los usamos',
      'Base legal',
      'Cuánto tiempo los guardamos',
      'Con quién compartimos tus datos',
      'Transferencias fuera de la Unión Europea',
      'Cookies y almacenamiento en tu navegador',
      'Cómo protegemos tus datos',
      'Tus derechos',
      'Cambios en esta política',
    ]);
  });

  it('identifica al responsable con un enlace para escribirle', () => {
    renderApp('/privacidad');
    expect(section('Quiénes somos')).toHaveTextContent(
      'El responsable del tratamiento de tus datos es Back to Nostalgia.',
    );
    for (const title of ['Quiénes somos', 'Tus derechos']) {
      const link = within(section(title)!).getByRole('link', { name: 'tnosltalgia.dev@gmail.com' });
      expect(link).toHaveAttribute('href', 'mailto:tnosltalgia.dev@gmail.com');
    }
  });

  it('no contiene datos de ejemplo ni marcadores', () => {
    renderApp('/privacidad');
    const text = screen.getByRole('main').textContent ?? '';
    expect(text).not.toMatch(/ejemplo|example\.com|\[|\]/i);
    expect(PRIVACY_CONTROLLER.contactEmail).toBe('tnosltalgia.dev@gmail.com');
  });

  it('explica las transferencias fuera de la UE y sus garantías', () => {
    renderApp('/privacidad');
    const s = section('Transferencias fuera de la Unión Europea');
    expect(s).toHaveTextContent(/se guardan en la Unión Europea, en Fráncfort \(Alemania\)/);
    expect(s).toHaveTextContent(/empresas de fuera de la Unión Europea/);
    expect(s).toHaveTextContent(/sobre todo desde Estados Unidos/);
    expect(s).toHaveTextContent(/cláusulas contractuales tipo aprobadas por la Comisión Europea/);
    expect(s).toHaveTextContent(/Marco de Privacidad de Datos UE-EE\. UU\./);
  });

  it('enumera lo que se guarda en el navegador y explica por qué no hay banner de cookies', () => {
    renderApp('/privacidad');
    const s = section('Cookies y almacenamiento en tu navegador');
    expect(s).toHaveTextContent('No usamos cookies.');
    expect(s).toHaveTextContent(/tu sesión/);
    expect(s).toHaveTextContent(/tus ajustes de sonido/);
    expect(s).toHaveTextContent(
      /los ficheros del juego, para que cargue rápido y puedas instalarlo/,
    );
    expect(s).toHaveTextContent(/No hay cookies de publicidad ni de analítica/);
    expect(s).toHaveTextContent(/por eso no verás un banner de cookies/);
  });

  it('explica cómo se protegen los datos', () => {
    renderApp('/privacidad');
    const s = section('Cómo protegemos tus datos');
    expect(s).toHaveTextContent('Todas las conexiones con el juego van cifradas.');
    expect(s).toHaveTextContent(/solo se accede a través de las funciones del juego/);
    expect(s).toHaveTextContent(/Tu código de cuenta no se guarda en claro/);
    expect(s).toHaveTextContent(
      /Tus partidas no las puede leer nadie más, salvo las respuestas del día que ven los miembros de tus grupos/,
    );
    expect(s).toHaveTextContent(/Los datos de cada grupo solo los ven sus miembros/);
  });

  it('explica que los cambios se publican en esta página con su fecha', () => {
    renderApp('/privacidad');
    expect(section('Cambios en esta política')).toHaveTextContent(
      /publicaremos la versión nueva en esta misma página y actualizaremos la fecha de «Última actualización»/,
    );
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

  it('habla de la hora de cada tema y nunca de preguntas', () => {
    renderApp('/privacidad');
    expect(screen.getByText(/la hora de cada\s+tema/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/pregunta/i);
  });

  it('muestra la fecha de la última actualización', () => {
    renderApp('/privacidad');
    expect(screen.getByText('Última actualización: 13 de diciembre de 2026.')).toBeInTheDocument();
  });

  it('no trata el email del jugador ni envía emails', () => {
    renderApp('/privacidad');
    expect(section('Qué datos tratamos')).not.toHaveTextContent(/Tu email|vincul/i);
    expect(section('Qué datos tratamos')).toHaveTextContent('No te pedimos el email.');
    expect(section('Con quién compartimos tus datos')).not.toHaveTextContent(/emails?\b/i);
  });

  it('dice quiénes son los encargados y que no se ceden datos a nadie más', () => {
    renderApp('/privacidad');
    const s = section('Con quién compartimos tus datos');
    expect(s).toHaveTextContent(/encargados del tratamiento/);
    expect(s).toHaveTextContent(/Supabase/);
    expect(s).toHaveTextContent(/Vercel/);
    expect(s).toHaveTextContent('No vendemos tus datos ni los cedemos a nadie más.');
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
    expect(section('Tus derechos')).toHaveTextContent(
      /La supresión la puedes hacer tú mismo con «Borrar mis datos»/,
    );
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
  it('los datos publicados son reales, sin marcadores ni datos de ejemplo', () => {
    expect(privacyHasPlaceholders()).toBe(false);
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
