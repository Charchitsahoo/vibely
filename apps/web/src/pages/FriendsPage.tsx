import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { EXPLORE } from '../components/layout/navigation';
import { PersonAvatar } from '../components/people/PersonAvatar';
import { PersonRowSkeletons } from '../components/people/PersonRow';
import { Button } from '../components/ui/Button';
import { buttonStyles } from '../components/ui/button-styles';
import { LoadProblem } from '../components/ui/LoadProblem';
import { Notice } from '../components/ui/Notice';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePresence } from '../hooks/usePresence';
import { useSocial } from '../hooks/useSocial';
import { useTask } from '../hooks/useTask';
import { acceptFriend, dismissRequest, removeFriend } from '../services/social';
import type { Person } from '../types/person';

const SMALL = 'h-10 px-4';

export function FriendsPage() {
  useDocumentTitle('Friends');
  const { friends } = useSocial();
  const { busy, problem, run } = useTask();
  const { data, error, reload } = friends;

  async function change(request: () => Promise<unknown>) {
    await run(request);
    reload();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title">Friends</h1>
        <Link to={EXPLORE.to} className={buttonStyles('secondary')}>
          Find people
        </Link>
      </div>
      {problem && (
        <Notice tone="problem" className="mt-6">
          {problem}
        </Notice>
      )}
      <div className="mt-8 grid gap-5">
        {error && <LoadProblem message={error.message} onRetry={reload} />}
        {!data && !error && <PersonRowSkeletons count={4} />}
        {data && data.incoming.length > 0 && (
          <PeopleSection title="Requests">
            {data.incoming.map((person) => (
              <PersonLine key={person.id} person={person}>
                <Button
                  className={SMALL}
                  disabled={busy}
                  onClick={() => void change(() => acceptFriend(person.id))}
                >
                  Accept
                </Button>
                <Button
                  variant="secondary"
                  className={SMALL}
                  disabled={busy}
                  onClick={() => void change(() => dismissRequest(person.id))}
                >
                  Decline
                </Button>
              </PersonLine>
            ))}
          </PeopleSection>
        )}
        {data && (
          <PeopleSection title={`Your friends (${data.friends.length})`}>
            {data.friends.length === 0 && (
              <li className="py-2 text-ink-soft">
                No friends yet. Find someone on the map and send them a request.
              </li>
            )}
            {data.friends.map((person) => (
              <PersonLine key={person.id} person={person} isFriend>
                <Link
                  to={`/messages/${person.id}`}
                  className={buttonStyles('secondary', 'md', SMALL)}
                >
                  Message
                </Link>
                {person.location && (
                  <Link
                    to="/dashboard"
                    state={{ person }}
                    className={buttonStyles('secondary', 'md', SMALL)}
                  >
                    Show on map
                  </Link>
                )}
                <RemoveButton
                  name={person.displayName}
                  disabled={busy}
                  onRemove={() => void change(() => removeFriend(person.id))}
                />
              </PersonLine>
            ))}
          </PeopleSection>
        )}
        {data && data.outgoing.length > 0 && (
          <PeopleSection title="Sent requests">
            {data.outgoing.map((person) => (
              <PersonLine key={person.id} person={person}>
                <Button
                  variant="secondary"
                  className={SMALL}
                  disabled={busy}
                  onClick={() => void change(() => dismissRequest(person.id))}
                >
                  Cancel request
                </Button>
              </PersonLine>
            ))}
          </PeopleSection>
        )}
      </div>
    </div>
  );
}

function PeopleSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-tile bg-surface p-5 shadow-tile sm:p-6">
      <h2 className="mb-2 text-heading">{title}</h2>
      <ul className="divide-y divide-white/8">{children}</ul>
    </section>
  );
}

interface PersonLineProps {
  person: Person;
  isFriend?: boolean;
  children: ReactNode;
}

function PersonLine({ person, isFriend = false, children }: PersonLineProps) {
  const presence = usePresence(person.id);
  const isOnline = isFriend && presence && presence !== 'offline';

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
      <PersonAvatar person={person} className="w-12" />
      <div className="min-w-36 grow basis-0">
        <p className="font-semibold wrap-anywhere">{person.displayName}</p>
        <p className="text-sm text-ink-mute">
          @{person.username}
          {isOnline && ' · Online'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  );
}

interface RemoveButtonProps {
  name: string;
  disabled: boolean;
  onRemove: () => void;
}

/** Asks once more, because the other person would have to accept again. */
function RemoveButton({ name, disabled, onRemove }: RemoveButtonProps) {
  const [asking, setAsking] = useState(false);

  return (
    <Button
      variant="ghost"
      className={SMALL}
      disabled={disabled}
      aria-label={asking ? `Really remove ${name}?` : `Remove ${name}`}
      onClick={() => (asking ? onRemove() : setAsking(true))}
      onBlur={() => setAsking(false)}
    >
      {asking ? 'Really remove?' : 'Remove'}
    </Button>
  );
}
