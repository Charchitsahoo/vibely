import { Link, NavLink, Outlet } from 'react-router';
import { cn } from '../../utils/cn';
import { SignOutButton } from '../auth/SignOutButton';
import { Logo, LogoMark } from '../ui/Logo';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/profile', label: 'Profile' },
];

/** Header and page frame for people who are signed in. */
export function AppLayout() {
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/8 bg-night/75 px-gutter backdrop-blur-xl">
        <div className="mx-auto flex h-[4.5rem] max-w-page items-center justify-between gap-2">
          <Link to="/" aria-label="Vibely home" className="rounded-lg">
            <LogoMark className="size-9 sm:hidden" />
            <Logo className="max-sm:hidden" />
          </Link>
          <nav aria-label="Main">
            <ul className="flex">
              {LINKS.map(({ to, label }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    className={({ isActive }) =>
                      cn(
                        'relative block rounded-full px-2 py-2 text-[0.9375rem] font-medium transition-colors duration-300 hover:text-ink sm:px-4 sm:text-base',
                        'after:absolute after:bottom-0 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-online after:transition after:duration-300 after:ease-bounce',
                        isActive ? 'text-ink' : 'text-ink-soft after:scale-0',
                      )
                    }
                  >
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <SignOutButton className="-mr-3 max-sm:px-3 sm:-mr-5" />
        </div>
      </header>
      <main className="px-gutter pt-12 pb-section lg:pt-16">
        <div className="mx-auto max-w-page">
          <Outlet />
        </div>
      </main>
    </>
  );
}
