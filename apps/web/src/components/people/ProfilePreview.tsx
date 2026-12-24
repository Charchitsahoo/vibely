import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { SPOT_ACCURACY_KM } from '../../config/map';
import { useLiveState, usePresence } from '../../hooks/usePresence';
import { useRequest } from '../../hooks/useRequest';
import { fetchProfile } from '../../services/people';
import type { Person } from '../../types/person';
import { formatDaysAgo } from '../../utils/format';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { LoadProblem } from '../ui/LoadProblem';
import { Skeleton } from '../ui/Skeleton';
import { PersonAvatar } from './PersonAvatar';

const FUTURE_ACTIONS = ['Wave', 'Message', 'Add friend'];

interface ProfilePreviewProps {
  person: Person;
  onClose: () => void;
  onShowOnMap: () => void;
  /** Called when this person has become hidden, or has appeared on or left the map. */
  onOutdated: () => void;
}

export function ProfilePreview({ person, onClose, onShowOnMap, onOutdated }: ProfilePreviewProps) {
  const ref = useRef<HTMLElement>(null);
  const [opener] = useState(() => document.activeElement);
  const presence = usePresence(person.id);
  // Someone who leaves the map may have become hidden, so the profile is loaded again.
  const hasLeft = useLiveState(({ spots }) => spots.get(person.id)?.person === null);
  const { data, error, reload } = useRequest(`${person.id} ${hasLeft}`, (signal) =>
    fetchProfile(person.id, signal),
  );
  const gone = error?.status === 404;
  const outdated = gone || (data !== undefined && data.onMap !== (person.location !== null));
  const reportOutdated = useEffectEvent(onOutdated);

  useEffect(() => {
    if (outdated) reportOutdated();
  }, [outdated]);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    return () => {
      // Closing with the keyboard would otherwise lose the place on the page.
      const lostFocus = document.activeElement === document.body;
      if (lostFocus && opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [opener]);

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={`${person.displayName}'s profile`}
      className="relative max-h-full overflow-y-auto overscroll-contain outline-none"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <div className="h-24 bg-linear-to-br from-violet to-azure max-lg:hidden" />
      <IconButton
        icon="close"
        label="Close profile"
        className="absolute top-3 right-3 lg:bg-night/40 lg:text-white lg:hover:bg-night/60"
        onClick={onClose}
      />
      <div className="p-5 lg:pt-0">
        <div className="flex items-center gap-4 pr-10 lg:block lg:pr-0">
          <PersonAvatar
            person={person}
            className="w-16 rounded-full lg:-mt-12 lg:mb-3 lg:w-22 lg:ring-4 lg:ring-surface"
          />
          <div className="min-w-0">
            <h2 className="text-heading wrap-anywhere">{person.displayName}</h2>
            <p className="text-ink-mute">
              @{person.username}
              {presence && ` · ${presence === 'offline' ? 'Offline' : 'Online'}`}
            </p>
          </div>
        </div>

        {gone ? (
          <p role="status" className="mt-4 text-ink-soft">
            This profile isn't available any more.
          </p>
        ) : (
          <>
            <div className="mt-3 min-h-6 text-ink-soft wrap-anywhere">
              {data && (data.bio || <span className="text-ink-mute">No bio yet.</span>)}
              {!data && !error && <Skeleton className="mt-1.5 h-4 w-4/5" />}
            </div>
            {error && <LoadProblem message={error.message} onRetry={reload} />}
            <PlaceNote person={person} live={presence === 'live'} />
            {person.location && (
              <Button className="mt-4 w-full" onClick={onShowOnMap}>
                Show on map
              </Button>
            )}
            <FutureActions />
          </>
        )}
      </div>
    </section>
  );
}

function PlaceNote({ person: { location }, live }: { person: Person; live: boolean }) {
  const updated = live ? 'sharing live' : `updated ${formatDaysAgo(location?.updatedDaysAgo ?? 0)}`;

  return (
    <p className="mt-4 flex gap-2.5 text-[0.9375rem] text-ink-soft">
      <Icon
        name={location ? 'pin' : 'eye-off'}
        className="mt-0.5 size-5 shrink-0 text-violet-bright"
      />
      {location
        ? `Somewhere within ${SPOT_ACCURACY_KM} km of this spot, ${updated}`
        : 'Not on the map at the moment'}
    </p>
  );
}

/** Announces what will be possible, without pretending that it already works. */
function FutureActions() {
  return (
    <div className="mt-5 border-t border-white/10 pt-4">
      <p id="future-actions" className="text-sm text-ink-mute">
        Coming soon
      </p>
      <div role="group" aria-labelledby="future-actions" className="mt-2.5 flex flex-wrap gap-2">
        {FUTURE_ACTIONS.map((action) => (
          <Button key={action} variant="secondary" className="h-10 px-4" disabled>
            {action}
          </Button>
        ))}
      </div>
    </div>
  );
}
