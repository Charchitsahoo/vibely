import { Link } from 'react-router';
import { useSocial } from '../../hooks/useSocial';
import { cn } from '../../utils/cn';
import { NOTIFICATIONS } from '../layout/navigation';
import { Icon } from '../ui/Icon';
import { CountBadge } from './CountBadge';

/** For small screens. The sidebar has its own entry. */
export function NotificationBell({ className }: { className?: string }) {
  const { unread } = useSocial();

  return (
    <Link
      to={NOTIFICATIONS.to}
      aria-label={
        unread.notifications > 0 ? `Notifications, ${unread.notifications} new` : 'Notifications'
      }
      className={cn(
        'relative grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-white/10 hover:text-ink',
        className,
      )}
    >
      <Icon name="bell" />
      <CountBadge count={unread.notifications} label="new" className="absolute top-0.5 right-0.5" />
    </Link>
  );
}
