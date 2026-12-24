import { type CSSProperties, useState } from 'react';
import mapUrl from '../../assets/maps/city-plan.svg';
import { maya } from '../../data/demo-people';
import type { Expression } from '../../data/expressions';
import { PLACE_NAMES, PREVIEW_FRIENDS, type PreviewFriend, YOU } from '../../data/preview-map';
import { useTimedEmote } from '../../hooks/useTimedEmote';
import type { Emote } from '../../types/avatar';
import { cn } from '../../utils/cn';
import { AvatarFace } from '../avatar/AvatarFace';
import { AvatarPin } from '../avatar/AvatarPin';
import { Reveal } from '../ui/Reveal';
import { Section, SectionHeading } from '../ui/Section';
import { type Delivery, DeliveryEffect, DeliveryToast } from './PreviewDelivery';
import { PreviewProfileCard } from './PreviewProfileCard';

const REACTION_EMOTES: Record<string, Emote> = {
  heart: 'jump',
  laugh: 'laugh',
  fire: 'dance',
  wave: 'wave',
  celebrate: 'celebrate',
};

function findFriend(id: string): PreviewFriend {
  return PREVIEW_FRIENDS.find((person) => person.id === id) ?? PREVIEW_FRIENDS[0]!;
}

export function ProductPreview() {
  const [selectedId, setSelectedId] = useState(maya.id);
  // The map also follows keyboard focus, so a focused marker is never off screen.
  const [centeredId, setCenteredId] = useState(maya.id);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const { emote, play } = useTimedEmote(2600);
  const friend = findFriend(selectedId);
  const centered = findFriend(centeredId);

  function send(kind: Delivery['kind'], item: Expression) {
    setDelivery({ key: Date.now(), kind, item, friend });
    // A gift needs a moment to cross the map before the avatar celebrates it.
    if (kind === 'reaction') play(REACTION_EMOTES[item.id] ?? 'jump');
  }

  return (
    <Section id="preview" labelledBy="preview-title" className="pt-16 lg:pt-24">
      <SectionHeading
        id="preview-title"
        title="Go on, say hi."
        lead="Pick a friend, then send a reaction or a gift and watch it land. This is a demo with made-up people, so it never asks for your location."
      />

      <Reveal className="mt-10 lg:mt-14" delay={0.1}>
        <div className="map-stage @container-[size] relative h-[43rem] overflow-clip rounded-stage border border-white/10 bg-surface shadow-tile lg:h-[40rem]">
          <div
            className="map-stage-layer absolute top-0 left-0"
            style={{ '--map-x': `${centered.x}%`, '--map-y': `${centered.y}%` } as CSSProperties}
          >
            <img src={mapUrl} alt="" loading="lazy" className="size-full" />
            <PlaceNames />
            <YouMarker />
            <ul aria-label="Friends on the demo map">
              {PREVIEW_FRIENDS.map((person) => (
                <FriendMarker
                  key={person.id}
                  friend={person}
                  selected={person.id === friend.id}
                  celebrating={person.id === friend.id && emote !== 'idle'}
                  onFocus={() => setCenteredId(person.id)}
                  onSelect={() => {
                    setSelectedId(person.id);
                    setCenteredId(person.id);
                  }}
                />
              ))}
            </ul>
            {delivery && (
              <DeliveryEffect
                key={delivery.key}
                delivery={delivery}
                onGiftLanded={() => play('celebrate')}
              />
            )}
          </div>

          <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(120%_90%_at_40%_45%,transparent_55%,rgb(7_8_20/0.75))]" />
          <OnlineSummary />
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-start gap-2 *:pointer-events-auto lg:inset-6 lg:flex-row lg:items-end lg:justify-between">
            <DeliveryToast delivery={delivery} />
            <PreviewProfileCard friend={friend} emote={emote} onSend={send} />
          </div>
        </div>
      </Reveal>
    </Section>
  );
}

function PlaceNames() {
  return PLACE_NAMES.map(({ name, x, y }) => (
    <span
      key={name}
      aria-hidden="true"
      className="absolute -translate-x-1/2 text-xs font-medium whitespace-nowrap text-azure-soft/70"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {name}
    </span>
  ));
}

function YouMarker() {
  return (
    <span
      className="absolute grid -translate-1/2 place-items-center"
      style={{ left: `${YOU.x}%`, top: `${YOU.y}%` }}
    >
      <span className="absolute size-14 rounded-full bg-violet-bright/50 opacity-0 motion-safe:animate-ping-soft" />
      <span className="size-5 rounded-full border-[3px] border-white bg-violet shadow-float" />
      <span className="absolute top-full mt-1.5 rounded-full bg-violet px-2 py-0.5 text-xs font-semibold">
        You
      </span>
    </span>
  );
}

interface FriendMarkerProps {
  friend: PreviewFriend;
  selected: boolean;
  celebrating: boolean;
  onFocus: () => void;
  onSelect: () => void;
}

function FriendMarker({ friend, selected, celebrating, onFocus, onSelect }: FriendMarkerProps) {
  return (
    <li
      className={cn('absolute -translate-x-1/2 -translate-y-full', selected && 'z-10')}
      style={{ left: `${friend.x}%`, top: `${friend.y}%` }}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${friend.name}, ${friend.online ? 'online' : 'offline'}`}
        onFocus={onFocus}
        onClick={onSelect}
        className={cn(
          'group/pin block origin-bottom rounded-full transition duration-500 ease-bounce hover:scale-110',
          selected && 'scale-125 hover:scale-125',
          !friend.online && 'opacity-75',
        )}
      >
        <AvatarPin
          person={friend}
          online={friend.online}
          mood={celebrating ? 'joy' : 'smile'}
          className="w-13 text-base"
        />
        <span
          className={cn(
            'absolute top-[calc(100%+0.75rem)] left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-xs font-semibold transition-colors',
            selected ? 'bg-white text-night' : 'bg-night/80 text-ink group-hover/pin:bg-night',
          )}
        >
          {friend.name}
        </span>
      </button>
    </li>
  );
}

function OnlineSummary() {
  const online = PREVIEW_FRIENDS.filter((person) => person.online);

  return (
    <div className="absolute top-4 left-4 flex items-center gap-3 rounded-full border border-white/10 bg-night/80 py-1.5 pr-4 pl-1.5 backdrop-blur-md lg:top-6 lg:left-6">
      <span className="flex -space-x-2.5" aria-hidden="true">
        {online.slice(0, 3).map((person) => (
          <AvatarFace
            key={person.id}
            look={person.look}
            backdrop={person.backdrop}
            className="size-8 ring-2 ring-night"
          />
        ))}
      </span>
      <span className="text-sm font-semibold">{online.length} friends online</span>
    </div>
  );
}
