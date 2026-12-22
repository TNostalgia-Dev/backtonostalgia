// jsdom no tiene canvas: se le da un contexto 2D falso que apunta lo que se
// dibuja, y los fotogramas se pasan a mano. La pose y las estelas se prueban en
// car.test.ts; aquí, que cada fase del salto llega a dibujarse sin fallos.
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioProvider } from '../audio/AudioProvider';
import { hopScore } from '../audio/carSounds';
import { fakeAudioEngine } from '../test/fakeAudioEngine';
import { carPose, cruiseBox, hopBrakeAt } from './car';
import { DeLorean } from './DeLorean';
import { carCharge, carEntry, carHop, carLift, carRoll, carShot, resetHop, warp } from './scene';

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

  describe('caja del coche en --car-top y --car-bottom', () => {
    const css = (name: string) => document.documentElement.style.getPropertyValue(name);
    const expectBox = (w: number, h: number) => {
      const box = cruiseBox(w, h);
      expect(css('--car-top')).toBe(`${String(box.top)}px`);
      expect(css('--car-bottom')).toBe(`${String(box.bottom)}px`);
    };

    it.each([
      ['con movimiento', false],
      ['con movimiento reducido', true],
    ])('%s, la publica, la actualiza al redimensionar y la quita al desmontar', (_, reduce) => {
      if (reduce) {
        vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
      }
      const { unmount } = render(<DeLorean />);
      expectBox(400, 800);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
      window.dispatchEvent(new Event('resize'));
      expectBox(400, 600);
      unmount();
      expect(css('--car-top')).toBe('');
      expect(css('--car-bottom')).toBe('');
    });
  });

  it('en pleno vuelo dibuja el coche, las llamas y el vapor de los chorros', () => {
    render(<DeLorean />);
    carHop.jump(0.5);
    carRoll.jump(1);
    const log = drawn(10);
    expect(log.filter((c) => c === 'drawImage')).toHaveLength(10);
    expect(log).toContain('createLinearGradient');
    expect(log).toContain('arc');
    // El vapor y las llamas se recortan en el suelo.
    expect(log.filter((c) => c === 'clip')).toHaveLength(20);
  });

  describe('pulsar el coche', () => {
    /** Centro del coche en crucero, en el canvas de 400 × 800 de estos tests. */
    const center = () => {
      const pose = carPose({
        w: 400,
        h: 800,
        warp: 0,
        lift: 0,
        charge: 0,
        shot: 0,
        sway: 0,
        side: 1,
        entry: 1,
        time: now,
      });
      return { clientX: pose.x, clientY: pose.y, isPrimary: true, button: 0 };
    };

    it('lo hace volar', () => {
      render(<DeLorean />);
      run(1);
      fireEvent.pointerDown(document.body, center());
      expect(carHop.isAnimating()).toBe(true);
    });

    it('suena el vuelo, con la frenada de esta ventana', () => {
      const audio = fakeAudioEngine();
      render(
        <AudioProvider engine={audio}>
          <DeLorean />
        </AudioProvider>,
      );
      run(1);
      fireEvent.pointerDown(document.body, { ...center(), clientX: 5, clientY: 5 });
      expect(audio.playCar).not.toHaveBeenCalled();
      fireEvent.pointerDown(document.body, center());
      expect(audio.playCar).toHaveBeenCalledOnce();
      expect(audio.playCar).toHaveBeenCalledWith(hopScore(hopBrakeAt(400, 800)));
    });

    it('encima de un botón, el toque es del botón', () => {
      render(<DeLorean />);
      run(1);
      const button = document.createElement('button');
      document.body.append(button);
      fireEvent.pointerDown(button, center());
      expect(carHop.isAnimating()).toBe(false);
      button.remove();
    });

    it('lejos del coche no hace nada', () => {
      render(<DeLorean />);
      run(1);
      fireEvent.pointerDown(document.body, { ...center(), clientX: 5, clientY: 5 });
      expect(carHop.isAnimating()).toBe(false);
    });

    it('tras desmontarse no hace nada', () => {
      const { unmount } = render(<DeLorean />);
      run(1);
      unmount();
      fireEvent.pointerDown(document.body, center());
      expect(carHop.isAnimating()).toBe(false);
    });

    it('con movimiento reducido no hace nada', () => {
      vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
      render(<DeLorean />);
      fireEvent.pointerDown(document.body, center());
      expect(carHop.isAnimating()).toBe(false);
    });

    describe('con contenido encima', () => {
      afterEach(() => {
        document.querySelectorAll('[data-encima]').forEach((el) => {
          el.remove();
        });
      });
      /** Un elemento encima del coche, con estos estilos. */
      const over = (tag: string, style: Partial<CSSStyleDeclaration> = {}) => {
        const el = document.createElement(tag);
        el.dataset.encima = '';
        Object.assign(el.style, style);
        document.body.append(el);
        return el;
      };

      for (const [name, style] of [
        ['fondo', { backgroundColor: 'rgb(20, 10, 40)' }],
        ['borde', { border: '1px solid rgb(255, 47, 185)' }],
        ['sombra', { boxShadow: '0 0 8px rgb(0, 0, 0)' }],
      ] as const) {
        it(`una tarjeta con ${name} lo tapa: ni vuela ni pone la mano`, () => {
          render(<DeLorean />);
          run(1);
          const card = over('div', style);
          fireEvent.pointerMove(card, center());
          expect(document.body.style.cursor).toBe('');
          fireEvent.pointerDown(card, center());
          expect(carHop.isAnimating()).toBe(false);
        });
      }

      it('dentro de una tarjeta, aunque el elemento pulsado sea transparente, tampoco', () => {
        render(<DeLorean />);
        run(1);
        const inner = document.createElement('div');
        over('div', { backgroundColor: 'rgb(20, 10, 40)' }).append(inner);
        fireEvent.pointerDown(inner, center());
        expect(carHop.isAnimating()).toBe(false);
      });

      it('una imagen lo tapa', () => {
        render(<DeLorean />);
        run(1);
        fireEvent.pointerDown(over('img'), center());
        expect(carHop.isAnimating()).toBe(false);
      });

      it('un contenedor transparente no lo tapa', () => {
        render(<DeLorean />);
        run(1);
        fireEvent.pointerDown(over('div'), center());
        expect(carHop.isAnimating()).toBe(true);
      });
    });

    describe('con texto encima', () => {
      /** Rectángulos de las letras de cualquier texto (jsdom no los calcula). */
      let rects: DOMRect[] = [];
      beforeEach(() => {
        Object.defineProperty(Range.prototype, 'getClientRects', {
          configurable: true,
          value: () => rects,
        });
      });
      afterEach(() => {
        Reflect.deleteProperty(Range.prototype, 'getClientRects');
        document.querySelectorAll('p').forEach((p) => {
          p.remove();
        });
      });
      const text = () => {
        const p = document.createElement('p');
        p.textContent = 'cuanto más rara la respuesta';
        document.body.append(p);
        return p;
      };
      const around = ({ clientX, clientY }: { clientX: number; clientY: number }, d: number) =>
        new DOMRect(clientX - d, clientY - d, 2 * d, 2 * d);

      it('sobre las letras no vuela', () => {
        render(<DeLorean />);
        run(1);
        rects = [around(center(), 4)];
        fireEvent.pointerDown(text(), center());
        expect(carHop.isAnimating()).toBe(false);
      });

      it('al lado de las letras, sí', () => {
        render(<DeLorean />);
        run(1);
        rects = [new DOMRect(0, 0, 10, 10)];
        fireEvent.pointerDown(text(), center());
        expect(carHop.isAnimating()).toBe(true);
      });

      it('el puntero es una mano solo donde un toque lo haría volar', () => {
        const { unmount } = render(<DeLorean />);
        run(1);
        const cursor = () => document.body.style.cursor;
        fireEvent.pointerMove(document.body, center());
        expect(cursor()).toBe('pointer');
        fireEvent.pointerMove(document.body, { ...center(), clientX: 5, clientY: 5 });
        expect(cursor()).toBe('');
        const button = document.createElement('button');
        document.body.append(button);
        fireEvent.pointerMove(button, center());
        expect(cursor()).toBe('');
        button.remove();
        rects = [around(center(), 4)];
        fireEvent.pointerMove(text(), center());
        expect(cursor()).toBe('');
        fireEvent.pointerMove(document.body, center());
        expect(cursor()).toBe('pointer');
        // Al pulsarlo despega: ya no es una mano.
        fireEvent.pointerDown(document.body, center());
        expect(carHop.isAnimating()).toBe(true);
        expect(cursor()).toBe('');
        fireEvent.pointerMove(document.body, center());
        expect(cursor()).toBe('');
        resetHop();
        fireEvent.pointerMove(document.body, center());
        expect(cursor()).toBe('pointer');
        unmount();
        expect(cursor()).toBe('');
      });
    });
  });
});
