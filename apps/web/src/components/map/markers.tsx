import { memo } from 'react';
import { Circle } from 'react-leaflet';
import { SPOT_ACCURACY_KM } from '../../config/map';
import { useLocationSharing } from '../../hooks/useLocationSharing';
import { usePresence } from '../../hooks/usePresence';
import { useSocket } from '../../hooks/useSocket';
import type { Account } from '../../types/account';
import type { Coordinates, PersonOnMap } from '../../types/person';
import { cn } from '../../utils/cn';
import { AccountAvatar } from '../account/AccountAvatar';
import { PinFrame } from '../avatar/PinFrame';
import { PersonAvatar } from '../people/PersonAvatar';
import { AvatarEffects } from '../social/AvatarEffects';
import { HtmlMarker } from './HtmlMarker';
import { toLatLng } from './map-view';

const PIN =
  'group/pin absolute bottom-0 left-0 block origin-bottom -translate-x-1/2 pb-2 motion-safe:animate-pop';
const GROWS =
  'origin-bottom transition-transform duration-300 ease-bounce group-hover/pin:scale-112';
const LABEL =
  'absolute top-[calc(100%+0.125rem)] left-1/2 max-w-36 -translate-x-1/2 truncate rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-float transition duration-200';

interface PersonMarkerProps {
  person: PersonOnMap;
  selected: boolean;
  showName: boolean;
  onSelect: (person: PersonOnMap) => void;
}

/** There can be many of these, so each one only renders again when its person changes. */
export const PersonMarker = memo(function PersonMarker(props: PersonMarkerProps) {
  const { person, selected, showName, onSelect } = props;
  const isLive = usePresence(person.id) === 'live';

  return (
    <HtmlMarker spot={person.location} layer={selected ? 2 : 0} onPress={() => onSelect(person)}>
      <button
        type="button"
        aria-label={`${person.displayName}${isLive ? ', sharing live' : ''}, show profile`}
        aria-pressed={selected}
        className={PIN}
      >
        <AvatarEffects userId={person.id}>
          <PinFrame
            className={cn('w-13', GROWS, selected && 'scale-125 group-hover/pin:scale-125')}
            tone={selected ? 'violet' : 'white'}
            live={isLive}
          >
            <PersonAvatar person={person} />
          </PinFrame>
        </AvatarEffects>
        <span
          className={cn(
            LABEL,
            selected ? 'bg-violet text-white' : 'bg-night/90 text-ink',
            !selected &&
              !showName &&
              'opacity-0 group-hover/pin:opacity-100 group-focus-visible/pin:opacity-100',
          )}
        >
          {person.displayName}
        </span>
      </button>
    </HtmlMarker>
  );
});

interface GroupMarkerProps {
  people: readonly [PersonOnMap, ...PersonOnMap[]];
  onOpen: () => void;
}

/** Stands for several people whose markers would cover each other. */
export function GroupMarker({ people, onOpen }: GroupMarkerProps) {
  const faces = people.slice(0, 4);

  return (
    <HtmlMarker spot={people[0].location} onPress={onOpen}>
      <button type="button" aria-label={`${people.length} people, zoom in`} className={PIN}>
        <PinFrame className={cn('w-15', GROWS)}>
          <span className="grid size-full auto-rows-fr grid-cols-2 gap-0.5 overflow-hidden rounded-full">
            {faces.map((person, index) => (
              <AccountAvatar
                key={person.id}
                user={person}
                shape="tile"
                // Two or three people share the circle in halves and quarters.
                className={cn(index < 4 - faces.length && 'row-span-2')}
              />
            ))}
          </span>
          <span className="absolute -top-1 -right-2 grid h-6 min-w-6 place-items-center rounded-full border-2 border-white bg-violet px-1.5 text-xs font-bold text-white tabular-nums">
            {people.length}
          </span>
        </PinFrame>
      </button>
    </HtmlMarker>
  );
}

interface YouMarkerProps {
  user: Account;
  spot: NonNullable<Account['location']>;
  onOpen: () => void;
}

/** The signed-in person's own spot. Stays below other people, so nobody gets covered. */
export function YouMarker({ user, spot, onOpen }: YouMarkerProps) {
  const { tracking } = useLocationSharing();
  const isConnected = useSocket().state === 'connected';

  return (
    <HtmlMarker spot={spot} layer={-1} onPress={onOpen}>
      <button type="button" aria-label="Your spot, change your location" className={PIN}>
        <AvatarEffects userId={user.id}>
          <PinFrame
            tone="violet"
            live={tracking === 'live' && isConnected}
            className={cn('w-13', GROWS)}
          >
            <AccountAvatar user={user} className="size-full" />
            <span
              className={cn(
                'absolute top-0 right-0 size-[26%] rounded-full border-2 border-white',
                isConnected ? 'bg-online' : 'bg-ink-mute',
              )}
            />
          </PinFrame>
        </AvatarEffects>
        <span className={cn(LABEL, 'bg-violet text-white')}>You</span>
      </button>
    </HtmlMarker>
  );
}

const AREA_STYLE = {
  color: 'var(--color-violet)',
  weight: 1.5,
  opacity: 0.55,
  fillOpacity: 0.1,
};

/** Shows that a spot is approximate: the real position is somewhere inside. */
export function ApproximateArea({ spot }: { spot: Coordinates }) {
  return (
    <Circle
      center={toLatLng(spot)}
      radius={SPOT_ACCURACY_KM * 1000}
      pathOptions={AREA_STYLE}
      interactive={false}
    />
  );
}
