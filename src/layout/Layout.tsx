import { Link, NavLink, Outlet } from 'react-router';
import { AudioControls } from '../audio/AudioControls';
import { Logo } from '../components/Logo';

const FOOTER_LINKS = [
  { to: '/estadisticas', label: 'Estadísticas' },
  { to: '/cuenta', label: 'Tu cuenta' },
  { to: '/privacidad', label: 'Privacidad' },
];

export function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-8 px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <Link
          to="/"
          className="text-ink hover:text-accent inline-block"
          aria-label="Back to Nostalgia: inicio"
        >
          <Logo />
        </Link>
        <AudioControls />
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-line border-t-2 pt-4">
        <nav aria-label="Pie de página">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `underline decoration-2 underline-offset-4 ${isActive ? 'text-accent' : 'text-muted hover:text-ink'}`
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
  );
}
