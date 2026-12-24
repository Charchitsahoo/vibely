import type { Person } from '../../types/person';
import { cn } from '../../utils/cn';
import { AccountAvatar } from '../account/AccountAvatar';

interface PersonAvatarProps {
  person: Pick<Person, 'avatar' | 'displayName' | 'online'>;
  className?: string;
}

/** Someone's photo. The dot only appears when it is known whether they are online. */
export function PersonAvatar({ person, className }: PersonAvatarProps) {
  return (
    <span className={cn('relative block shrink-0', className)}>
      <AccountAvatar user={person} className="w-full" />
      {person.online !== undefined && (
        <span
          className={cn(
            'absolute top-0 right-0 size-[26%] rounded-full border-2 border-white',
            person.online ? 'bg-online' : 'bg-ink-mute',
          )}
        >
          <span className="sr-only">{person.online ? 'Online' : 'Offline'}</span>
        </span>
      )}
    </span>
  );
}
