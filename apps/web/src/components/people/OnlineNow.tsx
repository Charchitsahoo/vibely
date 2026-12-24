import type { ReactNode } from 'react';
import { useLiveState } from '../../hooks/usePresence';
import { useSocket } from '../../hooks/useSocket';
import type { Person } from '../../types/person';
import { PersonRow, PersonRowSkeletons } from './PersonRow';

const ROWS = 8;

/** The people the server knows to be online at this moment. */
export function OnlineNow({ onSelect }: { onSelect: (person: Person) => void }) {
  const { state } = useSocket();
  const online = useLiveState((live) => live.online);
  const hasMore = useLiveState((live) => live.hasMore);

  if (!online) {
    if (state === 'connecting' || state === 'connected') return <PersonRowSkeletons count={2} />;
    return <Note>You'll see who is online as soon as the connection is back.</Note>;
  }
  if (online.size === 0) return <Note>Nobody else is online right now.</Note>;

  const people = [...online.values()];
  const others = people.length - ROWS;
  return (
    <>
      <ul className="-mx-2">
        {people.slice(0, ROWS).map((person) => (
          <li key={person.id}>
            <PersonRow person={person} onSelect={onSelect} />
          </li>
        ))}
      </ul>
      {others > 0 && (
        <Note>
          And {hasMore && 'more than '}
          {others} more.
        </Note>
      )}
    </>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-[0.9375rem] text-ink-soft">{children}</p>;
}
