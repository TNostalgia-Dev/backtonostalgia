import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalize } from '../domain/normalize';
import { AnswerInput, SUGGEST_DEBOUNCE_MS } from './AnswerInput';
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
    await act(async () => {
      resolve({ status: 'invalid' });
      await Promise.resolve();
    });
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

    expect(screen.getByRole('status')).toHaveTextContent('No está en la lista');
    expect(input()).toHaveValue('nevera');
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('el aviso es breve', async () => {
    render(<Harness />);
    await user.type(input(), 'nevera{Enter}');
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

describe('AnswerInput: sugerencias (7.4)', () => {
  it('pide la sugerencia cuando deja de escribir 200 ms y la muestra', async () => {
    const onSuggest = vi.fn((text: string) =>
      Promise.resolve(text === 'cartet' ? 'Cartera' : null),
    );
    render(<Harness onSuggest={onSuggest} />);
    await user.type(input(), 'cartet');

    expect(onSuggest).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(SUGGEST_DEBOUNCE_MS));
    expect(onSuggest).toHaveBeenCalledOnce();
    expect(onSuggest).toHaveBeenCalledWith('cartet', expect.any(AbortSignal));
    expect(screen.getByRole('button', { name: /¿Querías decir Cartera\?/ })).toBeInTheDocument();
  });

  it('no pide sugerencias con menos de 3 caracteres', async () => {
    const onSuggest = vi.fn(() => Promise.resolve('Cartera'));
    render(<Harness onSuggest={onSuggest} />);
    await user.type(input(), 'ca');
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(onSuggest).not.toHaveBeenCalled();
  });

  it('cancela la consulta anterior al seguir escribiendo', async () => {
    const signals: AbortSignal[] = [];
    const resolvers: ((value: string | null) => void)[] = [];
    const onSuggest = vi.fn((_text: string, signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<string | null>((resolve) => resolvers.push(resolve));
    });
    render(<Harness onSuggest={onSuggest} />);

    await user.type(input(), 'car');
    await act(() => vi.advanceTimersByTimeAsync(SUGGEST_DEBOUNCE_MS));
    await user.type(input(), 't');
    expect(signals[0]?.aborted).toBe(true);

    // La respuesta tardía de la consulta cancelada no se muestra.
    await act(async () => {
      resolvers[0]?.('Carta');
      await Promise.resolve();
    });
    expect(screen.queryByRole('button', { name: /¿Querías decir/ })).not.toBeInTheDocument();
  });

  it('al tocar la sugerencia se envía', async () => {
    render(<Harness onSuggest={() => Promise.resolve('Cartera')} />);
    await user.type(input(), 'cartet');
    await act(() => vi.advanceTimersByTimeAsync(SUGGEST_DEBOUNCE_MS));
    await user.click(screen.getByRole('button', { name: /¿Querías decir Cartera\?/ }));

    expect(acceptedList()).toHaveTextContent('Cartera');
    expect(input()).toHaveValue('');
  });

  it('con Tab se acepta la sugerencia y se envía', async () => {
    render(<Harness onSuggest={() => Promise.resolve('Cartera')} />);
    await user.type(input(), 'cartet');
    await act(() => vi.advanceTimersByTimeAsync(SUGGEST_DEBOUNCE_MS));
    await user.keyboard('{Tab}');

    expect(acceptedList()).toHaveTextContent('Cartera');
    expect(input()).toHaveFocus();
  });

  it('sin sugerencia, Tab mueve el foco como siempre', async () => {
    render(<Harness />);
    await user.type(input(), 'xyz');
    await user.keyboard('{Tab}');
    expect(input()).not.toHaveFocus();
  });

  it('no pide sugerencias para una respuesta que ya tiene', async () => {
    const onSuggest = vi.fn(() => Promise.resolve(null));
    render(
      <AnswerInput
        disabled={false}
        accepted={['Cartera']}
        onSubmit={vi.fn()}
        onSuggest={onSuggest}
      />,
    );
    await user.type(input(), 'cartera');
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(onSuggest).not.toHaveBeenCalled();
  });

  it('una sugerencia que falla no se muestra', async () => {
    render(<Harness onSuggest={() => Promise.reject(new Error('red'))} />);
    await user.type(input(), 'cartet');
    await act(() => vi.advanceTimersByTimeAsync(SUGGEST_DEBOUNCE_MS));
    expect(screen.queryByRole('button', { name: /¿Querías decir/ })).not.toBeInTheDocument();
  });
});
