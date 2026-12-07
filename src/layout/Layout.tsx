import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { AudioControls } from '../audio/AudioControls';
import { NeonSign } from '../components/NeonSign';
import { NeonRoad } from './NeonRoad';
import { Starfield } from './Starfield';

const FOOTER_LINKS = [
  { to: '/estadisticas', label: 'Estadísticas' },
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

/** Sin botón de inicio en la portada ni durante el reto (spec home-navigation). */
function showsHomeLink(pathname: string): boolean {
  return pathname !== '/' && pathname !== '/jugar' && !pathname.startsWith('/jugar/');
}

export function Layout() {
  const showHome = showsHomeLink(useLocation().pathname);
  return (
    <div className="flex min-h-dvh flex-col">
      <Starfield />
      <NeonRoad />
      <header className="flex flex-col">
        <div className="flex w-full items-center justify-between px-4 pt-2 pb-3 sm:px-6 sm:pt-3 sm:pb-2">
          {showHome ? <HomeLink /> : <span />}
          <AudioControls />
        </div>
        {/* El letrero no es un enlace: sus letras se pueden pulsar (spec brand-header). */}
        <p className="mx-auto block w-fit px-6 pt-6 pb-1 select-none sm:pt-9 sm:pb-2">
          <span className="sr-only">Back to Nostalgia</span>
          <NeonSign />
        </p>
      </header>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 pt-5 pb-6 sm:px-6">
        <main className="flex-1">
          <Outlet />
        </main>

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
      </div>
    </div>
  );
}
