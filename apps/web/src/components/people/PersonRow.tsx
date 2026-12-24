import { usePresence } from '../../hooks/usePresence';
import type { Person } from '../../types/person';
import { Icon } from '../ui/Icon';
import { Skeleton } from '../ui/Skeleton';
import { PersonAvatar } from './PersonAvatar';

interface PersonRowProps {
  person: Person;
  onSelect: (person: Person) => void;
}

export function PersonRow({ person, onSelect }: PersonRowProps) {
  const isLive = usePresence(person.id) === 'live';
  const place = isLive ? 'Sharing live' : 'On the map';

  return (
    <button
      type="button"
      onClick={() => onSelect(person)}
      className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors duration-200 hover:bg-white/8"
    >
      <PersonAvatar person={person} className="w-11" />
      <span className="min-w-0 grow">
        <span className="block truncate font-semibold">{person.displayName}</span>
        <span className="block truncate text-sm text-ink-mute">@{person.username}</span>
      </span>
      {person.location && (
        <span
          className="flex items-center gap-1 pr-1 text-sm font-semibold text-violet-bright"
          title={place}
        >
          <Icon name="pin" className="size-5" />
          {isLive ? 'Live' : <span className="sr-only">{place}</span>}
        </span>
      )}
    </button>
  );
}

/** Keeps the space of a few people while they are loading. */
export function PersonRowSkeletons({ count = 3 }: { count?: number }) {
  return (
    <div role="status">
      <span className="sr-only">Loading people</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-3 p-2">
          <Skeleton className="size-11 rounded-full" />
          <div className="grid grow gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
