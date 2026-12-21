// jsdom no tiene canvas: se le da un contexto 2D falso que apunta lo que se
// dibuja, y los fotogramas se pasan a mano. La pose y las estelas se prueban en
// car.test.ts; aquí, que cada fase del salto llega a dibujarse sin fallos.
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeLorean } from './DeLorean';
import { carCharge, carEntry, carLift, carShot, warp } from './scene';

let calls: string[] = [];
let frames: FrameRequestCallback[] = [];
let now = 0;

function fakeContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => undefined };
  return new Proxy({} as CanvasRenderingContext2D, {
    get:
      (_, name: string) =>
      (...args: unknown[]) => {
        calls.push(name);
        return name === 'createLinearGradient' ? gradient : args[0];
      },
    set: () => true,
  });
}

/** Pasa n fotogramas de 16 ms. */
function run(n: number) {
  act(() => {
    for (let i = 0; i < n; i++) {
      now += 16;
      const pending = frames;
      frames = [];
      pending.forEach((cb) => {
        cb(now);
      });
    }
  });
}

/** Lo dibujado en los fotogramas que se pasan. */
function drawn(n: number): string[] {
  calls = [];
  run(n);
  return calls;
}

beforeEach(() => {
  calls = [];
  frames = [];
  now = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(fakeContext as never);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
  // La imagen del coche, ya cargada.
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(320);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('DeLorean', () => {
  it('en crucero dibuja el coche, sin escapes encendidos ni fuego', () => {
    render(<DeLorean />);
    const log = drawn(5);
    expect(log.filter((c) => c === 'drawImage')).toHaveLength(5);
    expect(log).not.toContain('fillRect');
    expect(log).not.toContain('createLinearGradient');
  });

  it('al arrancar deja estelas en las ruedas y partículas', () => {
    render(<DeLorean />);
    warp.jump(0.5);
    const log = drawn(20);
    expect(log).toContain('createLinearGradient');
    expect(log).toContain('arc');
  });

  it('al cargar enciende los escapes, sin estela de luz', () => {
    render(<DeLorean />);
    warp.jump(0.5);
    carLift.jump(1);
    expect(drawn(5)).not.toContain('fillRect');
    carCharge.jump(0.6);
    const log = drawn(30);
    expect(log).toContain('fillRect');
    expect(log).not.toContain('stroke');
  });

  it('a toda velocidad deja la estela de luz', () => {
    render(<DeLorean />);
    warp.jump(1);
    carLift.jump(1);
    carCharge.jump(1);
    const log = drawn(30);
    expect(log).toContain('fillRect');
    expect(log).toContain('stroke');
  });

  it('tras el destello entra por abajo y deja fuego en el suelo', () => {
    render(<DeLorean />);
    carLift.jump(1);
    carShot.jump(1);
    run(5);
    // Como runWarp en el destello: fuera de la pantalla, por debajo.
    carLift.jump(0);
    carShot.jump(0);
    carEntry.jump(0);
    expect(drawn(1)).not.toContain('drawImage');

    carEntry.jump(0.5);
    run(5);
    carEntry.jump(1);
    const log = drawn(10);
    expect(log).toContain('drawImage');
    expect(log).toContain('createLinearGradient');
    // Se apaga en 1,2 s.
    run(100);
    expect(drawn(1)).not.toContain('createLinearGradient');
  });

  it('con la pestaña oculta deja de dibujar y vuelve al mostrarla', () => {
    render(<DeLorean />);
    run(1);
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(drawn(3)).toHaveLength(0);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(drawn(1)).toContain('drawImage');
  });

  it('al desmontarse no deja fotogramas pendientes', () => {
    const { unmount } = render(<DeLorean />);
    run(1);
    unmount();
    expect(frames).toHaveLength(0);
  });

  it('con movimiento reducido dibuja un solo fotograma y lo repite al cambiar de tamaño', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
    const { unmount } = render(<DeLorean />);
    expect(calls.filter((c) => c === 'drawImage')).toHaveLength(1);
    expect(frames).toHaveLength(0);
    calls = [];
    window.dispatchEvent(new Event('resize'));
    expect(calls).toContain('drawImage');
    unmount();
    calls = [];
    window.dispatchEvent(new Event('resize'));
    expect(calls).toHaveLength(0);
  });
});
