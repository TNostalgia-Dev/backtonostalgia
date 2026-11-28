import { Link, NavLink, Outlet } from 'react-router';
import { AudioControls } from '../audio/AudioControls';
import banner from '../assets/banner.webp';

const FOOTER_LINKS = [
  { to: '/estadisticas', label: 'Estadísticas' },
  { to: '/cuenta', label: 'Tu cuenta' },
  { to: '/privacidad', label: 'Privacidad' },
];

export function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-8 px-4 pt-3 pb-6 sm:px-6">
      <header className="flex flex-col gap-1">
        <div className="flex justify-end">
          <AudioControls />
        </div>
        <Link
          to="/"
          aria-label="Back to Nostalgia: inicio"
          className="-mx-4 block rounded-sm transition-[filter] duration-300 hover:brightness-125 sm:-mx-10"
        >
          {/* El recorte quita las franjas transparentes de arriba y abajo. */}
          <img
            src={banner}
            alt=""
            width={2000}
            height={440}
            fetchPriority="high"
            className="aspect-[2000/440] w-full [mask-image:linear-gradient(to_right,transparent,#000_5%,#000_95%,transparent)] object-cover"
          />
        </Link>
      </header>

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
  );
}
