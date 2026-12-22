// Alto visible de la app en --app-h y su desplazamiento en --app-top (design.md
// de juego-vivo, decisión 8, y de teclado-ios-escenario), y alto de la cabecera
// en --header-h.
// Safari en iOS no encoge el viewport de layout al abrir el teclado: encoge y
// desplaza la vista visible dentro de él, y solo visualViewport sabe cuánto
// queda a la vista y dónde. Sin visualViewport, 100dvh y 0 (CSS).
import { useEffect, type RefObject } from 'react';

export function useAppHeight() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--app-h', `${String(viewport.height)}px`);
      root.style.setProperty('--app-top', `${String(viewport.offsetTop)}px`);
    };
    update();
    // Safari desplaza la vista sin cambiar su alto: entonces solo llega 'scroll'.
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      root.style.removeProperty('--app-h');
      root.style.removeProperty('--app-top');
    };
  }, []);
}

/**
 * Alto de la cabecera en --header-h, para que la primera pantalla de la
 * portada ocupe justo el resto de la ventana (cambia con el ancho del letrero).
 */
export function useHeaderHeight(header: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = header.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty('--header-h', `${String(element.offsetHeight)}px`);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--header-h');
    };
  }, [header]);
}
