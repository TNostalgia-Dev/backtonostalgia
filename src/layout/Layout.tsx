import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { AudioControls } from '../audio/AudioControls';
import { NeonSign } from '../components/NeonSign';
import { DeLorean } from './DeLorean';
import { NeonRoad } from './NeonRoad';
import { flash, sceneX, sceneY } from './scene';
import { Starfield } from './Starfield';
import { useAppHeight, useHeaderHeight } from './useAppHeight';

const FOOTER_LINKS = [
  { to: '/estadisticas', label: 'Estadísticas' },
  { to: '/ranking', label: 'Ranking' },
  { to: '/grupos', label: 'Grupos' },
  { to: '/cuenta', label: 'Tu cuenta' },
  { to: '/privacidad', label: 'Privacidad' },
  { to: '/creditos', label: 'Créditos' },
];

/** Vuelta a la portada, con la misma pastilla que los controles de audio. */
function HomeLink() {
  return (
    <Link
      to="/"
      aria-label="Volver al inicio"
      className="group border-line/80 bg-bg/60 rounded-full border p-0.5 backdrop-blur-sm sm:p-1"
    >
      <span className="text-muted group-hover:text-ink font-display flex h-7 items-center gap-1 rounded-full pr-3 pl-2 text-sm font-extrabold tracking-wide uppercase italic transition-colors duration-200 sm:h-9 sm:pr-4">
        <svg
          viewBox="0 0 24 24"
          className="size-4 sm:size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15 5l-7 7 7 7" />
        </svg>
        Inicio
      </span>
    </Link>
  );
}

/** La pantalla de juego: sin letrero, sin pie y sin botón de inicio (specs game-stage y home-navigation). */
function isPlayRoute(pathname: string): boolean {
  return pathname === '/jugar' || pathname.startsWith('/jugar/');
}

/** Rutas de escenario: sin letrero, con la cabecera flotando y main a todo el ancho (spec brand-header). */
function isStageRoute(pathname: string): boolean {
  return isPlayRoute(pathname) || pathname === '/resultados';
}

function Footer() {
  return (
    <footer className="border-t border-transparent pt-4 [border-image:var(--sun)_1]">
      <nav aria-label="Pie de página">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {FOOTER_LINKS.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `underline decoration-1 transition-colors ${isActive ? 'text-accent decoration-accent' : 'text-muted hover:text-ink decoration-line'}`
                }
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}

/** Salida del letrero al entrar en una ruta de escenario. */
const LEAVE = { opacity: 0, transition: { duration: 0.2 } };

export function Layout() {
  const { pathname } = useLocation();
  const playing = isPlayRoute(pathname);
  const stage = isStageRoute(pathname);
  const showHome = !playing && pathname !== '/';
  useAppHeight();
  const header = useRef<HTMLElement>(null);
  useHeaderHeight(header);
  return (
    // Con movimiento reducido, Motion no anima transformaciones en toda la app.
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col">
        {/* Fondo: cielo, autopista y coche tiemblan juntos sin mover el contenido (scene.ts). */}
        <motion.div className="scene" style={{ x: sceneX, y: sceneY }} aria-hidden="true">
          <Starfield />
          <NeonRoad />
          <DeLorean />
        </motion.div>
        {/* Destello con el que acaba el salto (scene.ts): tapa la vuelta a crucero. */}
        <motion.div className="warp-flash" style={{ opacity: flash }} aria-hidden="true" />
        {/* En el escenario la cabecera flota: solo quedan "Inicio" (fuera de /jugar) y el audio. */}
        <header ref={header} className={stage ? 'absolute inset-x-0 top-0 z-20' : 'flex flex-col'}>
          <div className="flex w-full items-center justify-between px-4 pt-2 pb-3 sm:px-6 sm:pt-3 sm:pb-2">
            {showHome ? <HomeLink /> : <span />}
            <AudioControls />
          </div>
          <AnimatePresence initial={false}>
            {!stage && (
              // El letrero no es un enlace: sus letras se pueden pulsar (spec brand-header).
              <motion.p
                key="sign"
                exit={LEAVE}
                className="mx-auto block w-fit px-6 pt-6 pb-1 select-none sm:pt-9 sm:pb-2"
              >
                <span className="sr-only">Back to Nostalgia</span>
                <NeonSign />
              </motion.p>
            )}
          </AnimatePresence>
        </header>

        {stage ? (
          <>
            <main className="flex w-full flex-1 flex-col">
              <Outlet />
            </main>
            {/* La pantalla final lleva el pie al final del scroll, en la columna de siempre. */}
            {!playing && (
              <div className="mx-auto w-full max-w-2xl px-4 pt-8 pb-6 sm:px-6">
                <Footer />
              </div>
            )}
          </>
        ) : (
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 pt-5 pb-6 sm:px-6">
            <main className="flex-1">
              <Outlet />
            </main>
            <Footer />
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
