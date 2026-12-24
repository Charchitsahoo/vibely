import { Link, NavLink } from 'react-router';
import { useAccount } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import { AccountAvatar } from '../account/AccountAvatar';
import { SignOutButton } from '../auth/SignOutButton';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import { ConnectionStatus } from './ConnectionStatus';
import { HOME, type NavigationItem, PROFILE, SIDEBAR_ITEMS } from './navigation';

const ITEM = 'flex h-11 items-center gap-3 rounded-xl px-3 font-medium';

/** Main navigation on large screens. */
export function Sidebar({ className }: { className?: string }) {
  const user = useAccount();

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 flex w-(--spacing-sidebar) flex-col overflow-y-auto px-4 pt-6 pb-4',
        className,
      )}
    >
      <Link to={HOME.to} aria-label="Vibely home" className="self-start rounded-lg px-2">
        <Logo />
      </Link>
      <nav aria-label="Main" className="mt-8">
        <ul className="grid gap-1">
          {SIDEBAR_ITEMS.map((item) => (
            <li key={item.label}>
              <SidebarItem {...item} />
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-auto grid grid-cols-1 gap-1 border-t border-white/8 pt-4">
        <NavLink
          to={PROFILE.to}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-xl p-2 transition-colors duration-300 hover:bg-white/6',
              isActive && 'bg-white/8',
            )
          }
        >
          <AccountAvatar user={user} className="w-10" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{user.displayName}</span>
            <span className="block truncate text-sm text-ink-mute">@{user.username}</span>
          </span>
        </NavLink>
        <ConnectionStatus className="h-9 px-3" />
        <SignOutButton
          className={cn(ITEM, 'text-ink-soft transition-colors hover:bg-white/5 hover:text-ink')}
        />
      </div>
    </aside>
  );
}

function SidebarItem({ to, label, icon }: NavigationItem) {
  if (!to) {
    return (
      <span className={cn(ITEM, 'text-ink-mute')}>
        <Icon name={icon} />
        {label}
        <span className="ml-auto rounded-full bg-white/8 px-2 py-0.5 text-xs font-semibold">
          Soon
        </span>
      </span>
    );
  }
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          ITEM,
          'transition-colors duration-300 hover:text-ink',
          isActive
            ? 'bg-white/8 text-ink [&_svg]:text-violet-bright'
            : 'text-ink-soft hover:bg-white/5',
        )
      }
    >
      <Icon name={icon} />
      {label}
    </NavLink>
  );
}
