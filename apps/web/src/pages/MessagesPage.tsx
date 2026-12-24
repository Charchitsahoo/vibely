import { Link, NavLink, useParams } from 'react-router';
import { Conversation } from '../components/chat/Conversation';
import { FRIENDS, HOME, MESSAGES } from '../components/layout/navigation';
import { PersonAvatar } from '../components/people/PersonAvatar';
import { PersonRowSkeletons } from '../components/people/PersonRow';
import { CountBadge } from '../components/social/CountBadge';
import { NotificationBell } from '../components/social/NotificationBell';
import { buttonStyles } from '../components/ui/button-styles';
import { LoadProblem } from '../components/ui/LoadProblem';
import { LogoMark } from '../components/ui/Logo';
import { useAccount } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSocial } from '../hooks/useSocial';
import { cn } from '../utils/cn';
import { formatMoment } from '../utils/format';

/** All conversations, next to the open one if there is room. */
export function MessagesPage() {
  const { id } = useParams();
  const { friends, chats } = useSocial();
  const friend = friends.data?.friends.find((person) => person.id === id);
  useDocumentTitle(friend ? friend.displayName : MESSAGES.label);

  return (
    <main className="h-[calc(100dvh-var(--spacing-bottom-nav)-env(safe-area-inset-bottom))] lg:h-dvh lg:py-3 lg:pr-3">
      <div className="flex size-full overflow-clip lg:rounded-stage lg:border lg:border-white/10 lg:bg-surface">
        <div
          className={cn(
            'flex w-full flex-col lg:w-84 lg:border-r lg:border-white/10',
            id && 'max-lg:hidden',
          )}
        >
          <div className="flex items-center gap-3 px-5 pt-4 pb-3 lg:pt-6">
            <Link to={HOME.to} aria-label="Vibely home" className="rounded-lg lg:hidden">
              <LogoMark className="size-7" />
            </Link>
            <h1 className="grow text-heading">Messages</h1>
            <NotificationBell className="lg:hidden" />
          </div>
          <div className="min-h-0 grow overflow-y-auto px-3 pb-3">
            {friends.error && (
              <LoadProblem message={friends.error.message} onRetry={friends.reload} />
            )}
            {(!friends.data || !chats.data) && !friends.error ? (
              <PersonRowSkeletons />
            ) : (
              <ChatList />
            )}
          </div>
        </div>
        <div className={cn('min-w-0 grow', !id && 'max-lg:hidden')}>
          {friend ? (
            <Conversation key={friend.id} friend={friend} />
          ) : (
            <div className="grid size-full place-items-center p-6 text-center text-ink-soft">
              {id && friends.data ? (
                <div>
                  <p>You can only chat with your friends.</p>
                  <Link to={MESSAGES.to} className={buttonStyles('secondary', 'md', 'mt-4')}>
                    All messages
                  </Link>
                </div>
              ) : (
                !id && <p>Choose a friend to start chatting.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function ChatList() {
  const { id: accountId } = useAccount();
  const { friends, chats } = useSocial();
  const people = friends.data?.friends ?? [];
  if (people.length === 0) {
    return (
      <div className="px-2 text-ink-soft">
        <p>Add a friend first, then you can write to each other here.</p>
        <Link to={FRIENDS.to} className={buttonStyles('secondary', 'md', 'mt-4')}>
          Go to friends
        </Link>
      </div>
    );
  }

  const conversations = chats.data?.conversations ?? [];
  // The latest conversation first, then everyone without any messages.
  const getRank = (id: string) => {
    const index = conversations.findIndex(({ userId }) => userId === id);
    return index < 0 ? conversations.length : index;
  };
  return (
    <ul>
      {people
        .toSorted((a, b) => getRank(a.id) - getRank(b.id))
        .map((person) => {
          const chat = conversations.find(({ userId }) => userId === person.id);
          const last = chat?.lastMessage;
          return (
            <li key={person.id}>
              <NavLink
                to={`${MESSAGES.to}/${person.id}`}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-2xl p-2.5 transition-colors duration-200 hover:bg-white/6',
                    isActive && 'bg-white/8',
                  )
                }
              >
                <PersonAvatar person={person} className="w-12" />
                <span className="min-w-0 grow">
                  <span className="flex items-baseline gap-2">
                    <span className="grow truncate font-semibold">{person.displayName}</span>
                    {last && (
                      <span className="shrink-0 text-xs text-ink-mute">
                        {formatMoment(last.sentAt)}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        'grow truncate text-sm',
                        chat?.unread ? 'text-ink' : 'text-ink-mute',
                      )}
                    >
                      {last
                        ? `${last.senderId === accountId ? 'You: ' : ''}${last.text}`
                        : 'Say hello'}
                    </span>
                    <CountBadge count={chat?.unread ?? 0} label="unread" />
                  </span>
                </span>
              </NavLink>
            </li>
          );
        })}
    </ul>
  );
}
