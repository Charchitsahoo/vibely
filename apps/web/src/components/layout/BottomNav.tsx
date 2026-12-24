import { NavLink } from 'react-router';
import { cn } from '../../utils/cn';
import { Icon } from '../ui/Icon';
import { BOTTOM_ITEMS } from './navigation';

/** Main navigation on phones and tablets, within reach of a thumb. */
export function BottomNav({ className }: { className?: string }) {
  return (
    <nav
      aria-label="Main"
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t border-white/8 bg-night pb-[env(safe-area-inset-bottom)]',
        className,
      )}
    >
      <ul className="mx-auto grid h-(--spacing-bottom-nav) max-w-md grid-cols-4">
        {BOTTOM_ITEMS.map(({ to, label, icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                cn(
                  'grid h-full content-center justify-items-center gap-1 text-xs font-semibold transition-colors duration-300',
                  isActive ? 'text-ink' : 'text-ink-mute',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'grid h-7 w-14 place-items-center rounded-full transition-colors duration-300',
                      isActive && 'bg-violet',
                    )}
                  >
                    <Icon name={icon} />
                  </span>
                  {label.replace(' Map', '')}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
