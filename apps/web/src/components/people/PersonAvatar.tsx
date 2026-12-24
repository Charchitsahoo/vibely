import { usePresence } from '../../hooks/usePresence';
import type { Person } from '../../types/person';
import { cn } from '../../utils/cn';
import { AccountAvatar } from '../account/AccountAvatar';

interface PersonAvatarProps {
  person: Pick<Person, 'id' | 'avatar' | 'displayName'>;
  className?: string;
}

/** Someone's photo. The dot only appears when it is known whether they are online. */
export function PersonAvatar({ person, className }: PersonAvatarProps) {
  const presence = usePresence(person.id);

  return (
    <span className={cn('relative block shrink-0', className)}>
      <AccountAvatar user={person} className="w-full" />
      {presence && (
        <span
          className={cn(
            'absolute top-0 right-0 size-[26%] rounded-full border-2 border-white',
            presence === 'offline' ? 'bg-ink-mute' : 'bg-online',
          )}
        >
          <span className="sr-only">{presence === 'offline' ? 'Offline' : 'Online'}</span>
        </span>
      )}
    </span>
  );
}
