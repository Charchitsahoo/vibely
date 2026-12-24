import { Link, Outlet } from 'react-router';
import { Logo } from '../ui/Logo';
import { HOME } from './navigation';

/** Frame for the pages next to the map, such as the profile and the settings. */
export function PageFrame() {
  return (
    <>
      <header className="flex h-16 items-center px-gutter lg:hidden">
        <Link to={HOME.to} aria-label="Vibely home" className="rounded-lg">
          <Logo />
        </Link>
      </header>
      <main className="px-gutter pt-6 pb-[calc(var(--spacing-bottom-nav)+4rem)] lg:pt-14 lg:pb-20">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </>
  );
}
