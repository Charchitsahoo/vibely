import { Link, Outlet } from 'react-router';
import { NotificationBell } from '../social/NotificationBell';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import { HOME, SETTINGS } from './navigation';

/** Frame for the pages next to the map, such as the profile and the settings. */
export function PageFrame() {
  return (
    <>
      <header className="flex h-16 items-center justify-between px-gutter lg:hidden">
        <Link to={HOME.to} aria-label="Vibely home" className="rounded-lg">
          <Logo />
        </Link>
        <div className="-mr-2 flex">
          <NotificationBell />
          <Link
            to={SETTINGS.to}
            aria-label="Settings"
            className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-white/10 hover:text-ink"
          >
            <Icon name="settings" />
          </Link>
        </div>
      </header>
      <main className="px-gutter pt-6 pb-[calc(var(--spacing-bottom-nav)+4rem)] lg:pt-14 lg:pb-20">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </>
  );
}
