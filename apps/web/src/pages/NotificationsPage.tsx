import { useNavigate } from 'react-router';
import { AccountAvatar } from '../components/account/AccountAvatar';
import { PersonRowSkeletons } from '../components/people/PersonRow';
import { describeNotification } from '../components/social/social-items';
import { Button } from '../components/ui/Button';
import { LoadProblem } from '../components/ui/LoadProblem';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSocial } from '../hooks/useSocial';
import { useTask } from '../hooks/useTask';
import { markNotificationsRead } from '../services/social';
import type { Notification } from '../types/social';
import { cn } from '../utils/cn';
import { formatMoment } from '../utils/format';

export function NotificationsPage() {
  useDocumentTitle('Notifications');
  const { data, error, reload } = useSocial().notifications;
  const { busy, run } = useTask();
  const navigate = useNavigate();

  async function open(notification: Notification) {
    const { to } = describeNotification(notification);
    if (!notification.read) await run(() => markNotificationsRead(notification.id));
    if (to) void navigate(to);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title">Notifications</h1>
        {data && data.unread > 0 && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void run(() => markNotificationsRead())}
          >
            Mark all as read
          </Button>
        )}
      </div>
      <div className="mt-8 rounded-tile bg-surface p-3 shadow-tile">
        {error && <LoadProblem message={error.message} onRetry={reload} />}
        {!data && !error && <PersonRowSkeletons count={5} />}
        {data?.notifications.length === 0 && (
          <p className="p-3 text-ink-soft">
            Nothing yet. Friend requests, messages, gifts and reactions show up here.
          </p>
        )}
        <ul>
          {data?.notifications.map((notification) => {
            const { id, person, read, createdAt } = notification;
            const { text, image } = describeNotification(notification);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => void open(notification)}
                  className="flex w-full items-center gap-4 rounded-2xl p-3 text-left transition-colors duration-200 hover:bg-white/6"
                >
                  <span className="relative shrink-0">
                    <AccountAvatar user={person} className="w-12" />
                    {image && (
                      <img src={image} alt="" className="absolute -right-2 -bottom-1 size-7" />
                    )}
                  </span>
                  <span className="min-w-0 grow">
                    <span className={cn('block wrap-anywhere', read && 'text-ink-soft')}>
                      <strong className="font-semibold">{person.displayName}</strong> {text}
                    </span>
                    <span className="block text-sm text-ink-mute">{formatMoment(createdAt)}</span>
                  </span>
                  {!read && (
                    <span className="size-2.5 shrink-0 rounded-full bg-violet-bright">
                      <span className="sr-only">Unread</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
