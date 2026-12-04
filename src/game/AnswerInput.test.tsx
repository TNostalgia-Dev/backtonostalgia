import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalize } from '../domain/normalize';
import { AnswerInput } from './AnswerInput';
import type { SubmitResult } from './types';

const LIST = ['Cartera', 'Móvil', 'Llave'];

/** Envuelve el campo con un "servidor" que acepta las respuestas de LIST. */
function Harness({
  disabled = false,
  onSuggest = vi.fn(() => Promise.resolve(null)),
  submit,
}: {
  disabled?: boolean;
  onSuggest?: (text: string, signal: AbortSignal) => Promise<string | null>;
  submit?: (text: string) => Promise<SubmitResult>;
}) {
  const [accepted, setAccepted] = useState<string[]>([]);
  const onSubmit =
    submit ??
    ((text: string): Promise<SubmitResult> => {
      const label = LIST.find((l) => normalize(l) === normalize(text));
      if (label === undefined) return Promise.resolve({ status: 'invalid' });
      if (accepted.includes(label)) return Promise.resolve({ status: 'duplicate', label });
      setAccepted((list) => [...list, label]);
      return Promise.resolve({ status: 'accepted', label, accepted_count: accepted.length + 1 });
    });
  return (
    <AnswerInput
      disabled={disabled}
      accepted={accepted}
      onSubmit={onSubmit}
      onSuggest={onSuggest}
    />
  );
}

let user: ReturnType<typeof userEvent.setup>;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
});

afterEach(() => {
  vi.useRealTimers();
});

const input = () => screen.getByRole('textbox', { name: 'Tu respuesta' });
const acceptedList = () => screen.getByRole('list', { name: 'Respuestas aceptadas' });
/**
 * Una respuesta no válida encadena el envío, la consulta de sugerencia y el
 * repintado de React: avanzar el reloj deja que todo termine antes de comprobar.
 */
const settle = () => act(() => vi.advanceTimersByTimeAsync(50));

describe('AnswerInput: longitud máxima', () => {
  it('no deja escribir más de 100 caracteres', async () => {
    render(<Harness />);
    await user.type(input(), 'a'.repeat(120));
    expect(input()).toHaveValue('a'.repeat(100));
  });
});

describe('AnswerInput: envío (7.3)', () => {
  it('envía con Enter y añade la respuesta aceptada a la lista, sin rareza', async () => {
    render(<Harness />);
    await user.type(input(), 'cartera{Enter}');

    expect(acceptedList()).toHaveTextContent('Cartera');
    expect(acceptedList()).not.toHaveTextContent(/punto|Retro|Reliquia/);
    expect(screen.getByRole('heading', { name: 'Tus respuestas (1)' })).toBeInTheDocument();
    expect(input()).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('¡Dentro! Cartera');
  });

  it('vacía el campo al enviar para escribir la siguiente sin esperar al servidor', async () => {
    let resolve: (result: SubmitResult) => void = () => undefined;
    render(<Harness submit={() => new Promise((r) => (resolve = r))} />);
    await user.type(input(), 'cartera{Enter}');
    await user.type(input(), 'lla');
    await act(async () => {
      resolve({ status: 'accepted', label: 'Cartera', accepted_count: 1 });
      await Promise.resolve();
    });
    expect(input()).toHaveValue('lla');
  });

  it('si no es válida pero ya está escribiendo otra, no le pisa el texto', async () => {
    let resolve: (result: SubmitResult) => void = () => undefined;
    render(<Harness submit={() => new Promise((r) => (resolve = r))} />);
    await user.type(input(), 'nevera{Enter}');
    await user.type(input(), 'lla');
    resolve({ status: 'invalid' });
    await settle();
    expect(input()).toHaveValue('lla');
    expect(screen.getByRole('status')).toHaveTextContent('No está en la lista');
  });

  it('acepta varias respuestas seguidas', async () => {
    render(<Harness />);
    await user.type(input(), 'cartera{Enter}');
    await user.type(input(), 'llave{Enter}');
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Cartera',
      'Llave',
    ]);
  });

  it('una respuesta inválida avisa, no se añade y el texto sigue editable', async () => {
    render(<Harness />);
    await user.type(input(), 'nevera{Enter}');
    await settle();

    expect(screen.getByRole('status')).toHaveTextContent('No está en la lista');
    expect(input()).toHaveValue('nevera');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('el aviso es breve', async () => {
    render(<Harness />);
    await user.type(input(), 'nevera{Enter}');
    await settle();
    expect(screen.getByRole('status')).toHaveTextContent('No está en la lista');
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('una repetida dice "Ya la tienes" sin preguntar al servidor', async () => {
    const submit = vi.fn<(text: string) => Promise<SubmitResult>>(() =>
      Promise.resolve({ status: 'accepted', label: 'Móvil', accepted_count: 1 }),
    );
    function Accepted() {
      return (
        <AnswerInput
          disabled={false}
          accepted={['Móvil']}
          onSubmit={submit}
          onSuggest={() => Promise.resolve(null)}
        />
      );
    }
    render(<Accepted />);
    await user.type(input(), '  MOVIL {Enter}');

    expect(submit).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Ya la tienes');
    expect(input()).toHaveValue('');
  });

  it('si el servidor dice que es repetida, también dice "Ya la tienes"', async () => {
    render(<Harness submit={() => Promise.resolve({ status: 'duplicate', label: 'Cartera' })} />);
    await user.type(input(), 'cartera{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('Ya la tienes');
  });

  it('no envía texto vacío', async () => {
    const submit = vi.fn<(text: string) => Promise<SubmitResult>>();
    render(<Harness submit={submit} />);
    await user.type(input(), '   {Enter}');
    expect(submit).not.toHaveBeenCalled();
  });

  it('con la pregunta cerrada no muestra aviso', async () => {
    render(<Harness submit={() => Promise.resolve({ status: 'closed' })} />);
    await user.type(input(), 'cartera{Enter}');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('deshabilitado durante la lectura', () => {
    render(<Harness disabled />);
    expect(input()).toBeDisabled();
    expect(input()).toHaveAttribute('placeholder', 'Lee la pregunta…');
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
  });

  it('recibe el foco al habilitarse', () => {
    const { rerender } = render(<Harness disabled />);
    rerender(<Harness disabled={false} />);
    expect(input()).toHaveFocus();
  });
});

describe('AnswerInput: sugerencias al enviar', () => {
  const suggestCartera = () =>
    vi.fn((text: string) => Promise.resolve(text === 'cartet' ? 'Cartera' : null));
  const chip = () => screen.queryByRole('button', { name: /¿Querías decir/ });

  it('con sugerencia, el campo la contiene y se ve el chip sin aviso de error', async () => {
    const onSuggest = suggestCartera();
    render(<Harness onSuggest={onSuggest} />);
    await user.type(input(), 'cartet{Enter}');
    await settle();

    expect(onSuggest).toHaveBeenCalledWith('cartet', expect.any(AbortSignal));
    expect(input()).toHaveValue('Cartera');
    expect(chip()).toHaveTextContent('¿Querías decir Cartera?');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(input()).not.toHaveAttribute('aria-invalid');

    await user.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(acceptedList()).toHaveTextContent('Cartera');
    expect(input()).toHaveValue('');
    expect(chip()).not.toBeInTheDocument();
  });

  it('al tocar la sugerencia se envía', async () => {
    render(<Harness onSuggest={suggestCartera()} />);
    await user.type(input(), 'cartet{Enter}');
    await settle();
    await user.click(screen.getByRole('button', { name: /¿Querías decir Cartera\?/ }));

    expect(acceptedList()).toHaveTextContent('Cartera');
    expect(input()).toHaveValue('');
  });

  it('mientras escribe no pide sugerencias', async () => {
    const onSuggest = suggestCartera();
    render(<Harness onSuggest={onSuggest} />);
    await user.type(input(), 'cartet');
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onSuggest).not.toHaveBeenCalled();
    expect(chip()).not.toBeInTheDocument();
  });

  it('una respuesta aceptada o repetida no pide sugerencia', async () => {
    const onSuggest = suggestCartera();
    render(<Harness onSuggest={onSuggest} />);
    await user.type(input(), 'cartera{Enter}');
    await user.type(input(), 'cartera{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('Ya la tienes');
    expect(onSuggest).not.toHaveBeenCalled();
  });

  it('si la sugerencia falla, avisa como una no válida y conserva el texto', async () => {
    render(<Harness onSuggest={() => Promise.reject(new Error('red'))} />);
    await user.type(input(), 'cartet{Enter}');
    await settle();
    expect(screen.getByRole('status')).toHaveTextContent('No está en la lista');
    expect(input()).toHaveValue('cartet');
    expect(chip()).not.toBeInTheDocument();
  });

  it('si ya escribe otra antes de llegar la sugerencia, no le pisa el texto', async () => {
    let resolve: (label: string | null) => void = () => undefined;
    render(<Harness onSuggest={() => new Promise((r) => (resolve = r))} />);
    await user.type(input(), 'cartet{Enter}');
    await settle();
    await user.type(input(), 'lla');
    resolve('Cartera');
    await settle();
    expect(input()).toHaveValue('lla');
    expect(chip()).not.toBeInTheDocument();
  });

  it('al editar el texto sugerido desaparece el chip', async () => {
    render(<Harness onSuggest={suggestCartera()} />);
    await user.type(input(), 'cartet{Enter}');
    await settle();
    expect(chip()).toBeInTheDocument();
    await user.type(input(), 's');
    expect(chip()).not.toBeInTheDocument();
  });

  it('con el chip visible, Tab mueve el foco y no envía nada', async () => {
    render(<Harness onSuggest={suggestCartera()} />);
    await user.type(input(), 'cartet{Enter}');
    await settle();
    expect(chip()).toBeInTheDocument();
    await user.keyboard('{Tab}');
    expect(input()).not.toHaveFocus();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});

describe('AnswerInput: foco tras enviar', () => {
  const enviar = () => screen.getByRole('button', { name: 'Enviar' });

  it('con el botón Enviar, el campo queda vacío y con el foco', async () => {
    render(<Harness />);
    await user.type(input(), 'cartera');
    await user.click(enviar());
    expect(input()).toHaveValue('');
    expect(input()).toHaveFocus();
  });

  it('con Enter, el campo queda vacío y con el foco', async () => {
    render(<Harness />);
    await user.type(input(), 'cartera{Enter}');
    expect(input()).toHaveValue('');
    expect(input()).toHaveFocus();
  });

  it('al tocar la sugerencia, el campo queda con el foco', async () => {
    render(<Harness onSuggest={(text) => Promise.resolve(text === 'cartet' ? 'Cartera' : null)} />);
    await user.type(input(), 'cartet{Enter}');
    await settle();
    await user.click(screen.getByRole('button', { name: /¿Querías decir Cartera\?/ }));
    expect(acceptedList()).toHaveTextContent('Cartera');
    expect(input()).toHaveFocus();
  });

  it('una no válida enviada con el botón conserva el texto y el foco', async () => {
    render(<Harness />);
    await user.type(input(), 'xyz');
    await user.click(enviar());
    await settle();
    expect(input()).toHaveValue('xyz');
    expect(input()).toHaveFocus();
  });
});
