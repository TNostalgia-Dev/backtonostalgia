import { Link, NavLink, Outlet } from 'react-router';
import { AudioControls } from '../audio/AudioControls';
import { NeonSign } from '../components/NeonSign';
import { NeonRoad } from './NeonRoad';
import { Starfield } from './Starfield';

const FOOTER_LINKS = [
  { to: '/estadisticas', label: 'Estadísticas' },
  { to: '/cuenta', label: 'Tu cuenta' },
  { to: '/privacidad', label: 'Privacidad' },
];

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Starfield />
      <NeonRoad />
      <header className="flex flex-col">
        <div className="mx-auto flex w-full max-w-4xl justify-end px-4 pt-2 pb-3 sm:px-6 sm:pt-3 sm:pb-2">
          <AudioControls />
        </div>
        <Link
          to="/"
          aria-label="Back to Nostalgia: inicio"
          className="neon-link mx-auto block w-fit px-6 pt-6 pb-1 sm:pt-9 sm:pb-2"
        >
          <NeonSign />
        </Link>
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
