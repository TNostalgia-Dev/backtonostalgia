import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useAppHeight } from './useAppHeight';

class FakeViewport extends EventTarget {
  height = 640;
  offsetTop = 0;
}

describe('useAppHeight', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'visualViewport');
  });

  it('sigue el alto de visualViewport y lo quita al desmontar', () => {
    const viewport = new FakeViewport();
    Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
    const root = document.documentElement;

    const { unmount } = renderHook(() => {
      useAppHeight();
    });
    expect(root.style.getPropertyValue('--app-h')).toBe('640px');

    // Se abre el teclado.
    viewport.height = 360;
    viewport.dispatchEvent(new Event('resize'));
    expect(root.style.getPropertyValue('--app-h')).toBe('360px');

    unmount();
    expect(root.style.getPropertyValue('--app-h')).toBe('');
  });

  it('sigue el desplazamiento de la vista (Safari con el teclado abierto)', () => {
    const viewport = new FakeViewport();
    Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
    const root = document.documentElement;

    const { unmount } = renderHook(() => {
      useAppHeight();
    });
    expect(root.style.getPropertyValue('--app-top')).toBe('0px');

    // Safari desplaza la vista sin cambiar su alto: solo llega 'scroll'.
    viewport.offsetTop = 280;
    viewport.dispatchEvent(new Event('scroll'));
    expect(root.style.getPropertyValue('--app-top')).toBe('280px');

    unmount();
    expect(root.style.getPropertyValue('--app-top')).toBe('');
  });

  it('sin visualViewport no fija nada', () => {
    renderHook(() => {
      useAppHeight();
    });
    expect(document.documentElement.style.getPropertyValue('--app-h')).toBe('');
  });
});
