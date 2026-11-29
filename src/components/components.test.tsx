import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { Button, ButtonLink } from './Button';
import { CrtFrame } from './CrtFrame';
import { LOGO_PIXELS } from './logoPixels';
import { Page } from './Page';
import { LoadingStatus, SkeletonBlock } from './Skeleton';
import { TextInput } from './TextInput';

describe('Button', () => {
  it('es un botón normal por defecto (no envía formularios)', () => {
    render(<Button>Terminar</Button>);
    expect(screen.getByRole('button', { name: 'Terminar' })).toHaveAttribute('type', 'button');
  });

  it('llama a onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Siguiente</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('no responde deshabilitado', async () => {
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} disabled variant="secondary">
        Enviar
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ButtonLink es un enlace', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/jugar">Jugar</ButtonLink>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Jugar' })).toHaveAttribute('href', '/jugar');
  });
});

describe('TextInput', () => {
  it('asocia la etiqueta al campo', () => {
    render(<TextInput label="Tu respuesta" />);
    expect(screen.getByLabelText('Tu respuesta')).toBeInTheDocument();
  });

  it('puede ocultar la etiqueta sin perder el nombre accesible', () => {
    render(<TextInput label="Tu respuesta" hideLabel />);
    expect(screen.getByText('Tu respuesta')).toHaveClass('sr-only');
    expect(screen.getByRole('textbox', { name: 'Tu respuesta' })).toBeInTheDocument();
  });

  it('describe el error con el mensaje de ayuda', () => {
    render(<TextInput label="Email" hint="Email no válido" invalid />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Email no válido');
  });

  it('sin error no marca el campo como inválido', () => {
    render(<TextInput label="Email" hint="Te enviaremos un enlace" />);
    expect(screen.getByRole('textbox', { name: 'Email' })).not.toHaveAttribute('aria-invalid');
  });
});

describe('CrtFrame', () => {
  it('muestra su contenido', () => {
    render(<CrtFrame>Hola</CrtFrame>);
    expect(screen.getByText('Hola')).toHaveClass('crt');
  });
});

describe('Page', () => {
  it('muestra el título solo, en su propia tarjeta, antes del contenido', () => {
    render(
      <Page title="Privacidad">
        <p>contenido</p>
      </Page>,
    );
    const heading = screen.getByRole('heading', { level: 1, name: 'Privacidad' });
    const card = heading.parentElement;
    expect(card).toHaveClass('crt');
    expect(card?.children).toHaveLength(1);
    expect(card).not.toHaveTextContent('contenido');
    expect(card?.nextElementSibling).toBe(screen.getByText('contenido'));
  });

  it('con hideTitle no pinta la tarjeta y deja el título para lectores de pantalla', () => {
    const { container } = render(
      <Page title="El reto de hoy" hideTitle>
        <p>contenido</p>
      </Page>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'El reto de hoy' })).toHaveClass(
      'sr-only',
    );
    expect(container.querySelector('.crt')).toBeNull();
  });
});

describe('LoadingStatus', () => {
  it('anuncia un único «Cargando…» y oculta los bloques', () => {
    render(
      <LoadingStatus>
        <SkeletonBlock className="h-6" />
        <p>bloque</p>
      </LoadingStatus>,
    );
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.getByText('bloque').closest('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe('logoPixels (iconos de la app)', () => {
  it('dibuja la esfera, las manecillas y la flecha', () => {
    const colors = new Set(LOGO_PIXELS.map((pixel) => pixel.color));
    expect(colors).toEqual(new Set(['face', 'hands', 'arrow']));
    expect(LOGO_PIXELS.every(({ x, y }) => x >= 0 && x < 16 && y >= 0 && y < 16)).toBe(true);
  });
});
