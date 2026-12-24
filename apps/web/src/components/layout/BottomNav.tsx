import { NavLink } from 'react-router';
import { useSocial } from '../../hooks/useSocial';
import { useSocket } from '../../hooks/useSocket';
import { cn } from '../../utils/cn';
import { CountBadge } from '../social/CountBadge';
import { Icon } from '../ui/Icon';
import { ConnectionStatus } from './ConnectionStatus';
import { BOTTOM_ITEMS } from './navigation';

/** Main navigation on phones and tablets, within reach of a thumb. */
export function BottomNav({ className }: { className?: string }) {
  const { state } = useSocket();
  const { unread } = useSocial();

  return (
    <nav
      aria-label="Main"
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t border-white/8 bg-night pb-[env(safe-area-inset-bottom)]',
        className,
      )}
    >
      {/* There is only room for this when something is wrong. */}
      {(state === 'reconnecting' || state === 'disconnected') && (
        <ConnectionStatus className="absolute inset-x-0 bottom-full h-9 justify-center border-t border-white/8 bg-night" />
      )}
      <ul className="mx-auto grid h-(--spacing-bottom-nav) max-w-md grid-cols-5">
        {BOTTOM_ITEMS.map(({ to, label, icon, badge }) => (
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
                      'relative grid h-7 w-14 place-items-center rounded-full transition-colors duration-300',
                      isActive && 'bg-violet',
                    )}
                  >
                    <Icon name={icon} />
                    {badge && (
                      <CountBadge
                        count={unread[badge]}
                        label="new"
                        className="absolute -top-1 right-1"
                      />
                    )}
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
