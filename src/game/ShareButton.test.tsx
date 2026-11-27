import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShareButton } from './ShareButton';

const TEXT = 'Back to Nostalgia #12 ⏪ 1981 (−45 años)\n🟨🟪⬜\n🟩\n➖\nhttps://backtonostalgia.es';

function stubNavigator(
  share?: (data: ShareData) => Promise<void>,
  writeText?: (text: string) => Promise<void>,
) {
  vi.stubGlobal('navigator', {
    ...navigator,
    share,
    clipboard: writeText === undefined ? undefined : { writeText },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ShareButton', () => {
  it('usa la función nativa de compartir si existe', async () => {
    const share = vi.fn(() => Promise.resolve());
    const writeText = vi.fn(() => Promise.resolve());
    stubNavigator(share, writeText);
    render(<ShareButton text={TEXT} />);
    await userEvent.click(screen.getByRole('button', { name: 'Compartir' }));

    expect(share).toHaveBeenCalledWith({ text: TEXT });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('si no existe, copia el texto al portapapeles', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    stubNavigator(undefined, writeText);
    render(<ShareButton text={TEXT} />);
    await userEvent.click(screen.getByRole('button', { name: 'Compartir' }));

    expect(writeText).toHaveBeenCalledWith(TEXT);
    expect(await screen.findByRole('status')).toHaveTextContent('¡Copiado!');
  });

  it('si el jugador cancela el menú de compartir, no copia nada', async () => {
    const share = vi.fn(() => Promise.reject(new DOMException('cancelado', 'AbortError')));
    const writeText = vi.fn(() => Promise.resolve());
    stubNavigator(share, writeText);
    render(<ShareButton text={TEXT} />);
    await userEvent.click(screen.getByRole('button', { name: 'Compartir' }));

    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('si compartir falla por otra razón, copia el texto', async () => {
    const share = vi.fn(() => Promise.reject(new DOMException('no permitido', 'NotAllowedError')));
    const writeText = vi.fn(() => Promise.resolve());
    stubNavigator(share, writeText);
    render(<ShareButton text={TEXT} />);
    await userEvent.click(screen.getByRole('button', { name: 'Compartir' }));

    expect(writeText).toHaveBeenCalledWith(TEXT);
  });

  it('si no puede copiar, muestra el texto para copiarlo a mano', async () => {
    stubNavigator(undefined, undefined);
    render(<ShareButton text={TEXT} />);
    await userEvent.click(screen.getByRole('button', { name: 'Compartir' }));

    const textarea = await screen.findByRole('textbox', { name: /No se ha podido copiar/ });
    expect(textarea).toHaveValue(TEXT);
    await userEvent.click(textarea);
    expect(textarea).toHaveFocus();
  });
});
