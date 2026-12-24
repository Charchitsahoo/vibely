import { useInView } from 'framer-motion';
import * as m from 'framer-motion/m';
import { type ReactNode, useRef } from 'react';
import cityUrl from '../../assets/maps/city-isometric.svg';
import { aisha, type DemoPerson, ira, kabir, leo, maya, theo, zoe } from '../../data/demo-people';
import { gifts, reactions } from '../../data/expressions';
import { useStoryBeat } from '../../hooks/useStoryBeat';
import type { Emote } from '../../types/avatar';
import { EASE_SOFT } from '../../utils/motion';
import { AvatarPin } from '../avatar/AvatarPin';
import { Character } from '../avatar/Character';
import { ReactionBurst } from '../avatar/ReactionBurst';

/** Everyone stands on a plaza of the illustrated city, in percent of its size. */
const PLACES = {
  leo: { person: leo, x: 50, y: 70.4 },
  maya: { person: maya, x: 74.7, y: 63.6 },
  aisha: { person: aisha, x: 58.2, y: 36.4 },
  zoe: { person: zoe, x: 82.9, y: 29.6 },
} as const;

type Place = keyof typeof PLACES;

interface Beat {
  emotes: Partial<Record<Place, Emote>>;
  burst?: { over: Place; src: string };
  delivery?: boolean;
}

const STORY: readonly Beat[] = [
  { emotes: { maya: 'wave' }, burst: { over: 'maya', src: reactions.wave.src } },
  { emotes: { leo: 'wave' }, delivery: true },
  { emotes: { maya: 'celebrate' }, burst: { over: 'maya', src: reactions.heart.src } },
  { emotes: { zoe: 'dance' }, burst: { over: 'zoe', src: reactions.fire.src } },
  { emotes: { aisha: 'laugh' }, burst: { over: 'aisha', src: reactions.laugh.src } },
];

/** Street route from Leo across the bridge to Maya, in the city's own coordinates. */
const ROUTE = [
  [800, 788],
  [866, 826],
  [1129, 674],
  [1195, 712],
] as const;
const ROUTE_PATH = `M${ROUTE.map((point) => point.join(' ')).join('L')}`;
const ROUTE_TIMES = [0, 0.16, 0.84, 1];

function Resident({ place, emote, order }: { place: Place; emote: Emote; order: number }) {
  const { person, x, y } = PLACES[place];

  return (
    <div
      className="absolute w-[10.5cqw] -translate-x-1/2 -translate-y-[96%]"
      style={{ left: `${x}%`, top: `${y}%`, zIndex: Math.round(y) }}
    >
      <span
        className="absolute bottom-[-7%] left-1/2 aspect-[1.75] w-[125%] -translate-x-1/2"
        style={{ color: person.look.top }}
      >
        <span className="absolute inset-0 rounded-[50%] bg-[radial-gradient(closest-side,currentColor,transparent)] opacity-45" />
        <span className="absolute inset-[10%] rounded-[50%] border-2 border-current opacity-0 motion-safe:animate-ping-soft" />
      </span>
      <m.div
        className="relative"
        initial={{ opacity: 0, y: -70 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: 0.45 + order * 0.13,
          y: { type: 'spring', stiffness: 210, damping: 15, delay: 0.45 + order * 0.13 },
        }}
      >
        <Character look={person.look} emote={emote} className="w-full" />
        <NameTag person={person} />
      </m.div>
    </div>
  );
}

function NameTag({ person }: { person: DemoPerson }) {
  return (
    <span className="absolute bottom-[calc(100%+0.35rem)] left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/14 bg-night/85 px-2.5 py-1 text-xs font-semibold shadow-float sm:text-sm">
      <span className="size-2 rounded-full bg-online" />
      {person.name}
    </span>
  );
}

interface FloatingProps {
  x: number;
  y: number;
  delay: number;
  className: string;
  children: ReactNode;
}

/** A marker or gift hovering above the rooftops. */
function Floating({ x, y, delay, className, children }: FloatingProps) {
  return (
    <m.div
      className={`absolute z-[90] ${className}`}
      style={{ left: `${x}%`, top: `${y}%` }}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.95 + delay * 0.12 }}
    >
      <div className="motion-safe:animate-bob" style={{ animationDelay: `${delay * -1.7}s` }}>
        {children}
      </div>
    </m.div>
  );
}

export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.25 });
  const { beat } = useStoryBeat(STORY.length, 2900, inView);
  const { emotes, burst, delivery } = STORY[beat] ?? {};

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="hero-scene pointer-events-none relative h-[27rem] overflow-hidden select-none sm:h-[38rem] lg:absolute lg:inset-0 lg:h-auto"
    >
      <m.div
        className="hero-scene-stage @container absolute aspect-[10/7]"
        initial={{ opacity: 0, scale: 1.05 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.4, ease: EASE_SOFT }}
      >
        <img src={cityUrl} alt="" className="size-full" fetchPriority="high" />

        <svg viewBox="0 0 1600 1120" className="absolute inset-0 size-full" fill="none">
          <m.path
            d={ROUTE_PATH}
            stroke="var(--color-violet-bright)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.95 }}
            transition={{ duration: 1.3, delay: 1, ease: 'easeInOut' }}
          />
          {delivery && (
            <m.g
              key={beat}
              initial={{ x: ROUTE[0][0], y: ROUTE[0][1], opacity: 0 }}
              animate={{
                x: ROUTE.map(([x]) => x),
                y: ROUTE.map(([, y]) => y),
                opacity: [0, 1, 1, 0],
              }}
              transition={{
                duration: 2.4,
                times: ROUTE_TIMES,
                ease: 'linear',
                opacity: { duration: 2.4, times: [0, 0.08, 0.94, 1] },
              }}
            >
              <image href={gifts.mysteryBox.src} x="-34" y="-62" width="68" height="68" />
            </m.g>
          )}
        </svg>

        {(Object.keys(PLACES) as Place[]).map((place, order) => (
          <Resident key={place} place={place} order={order} emote={emotes?.[place] ?? 'idle'} />
        ))}

        {burst && (
          <div
            key={beat}
            className="absolute z-[95]"
            style={{ left: `${PLACES[burst.over].x}%`, top: `${PLACES[burst.over].y - 21}%` }}
          >
            <ReactionBurst src={burst.src} className="size-[4.4cqw] -translate-x-1/2" rise={84} />
          </div>
        )}

        <Floating x={67} y={15} delay={1} className="w-[4.6cqw]">
          <AvatarPin person={kabir} />
        </Floating>
        <Floating x={84.5} y={45} delay={2} className="w-[4.6cqw]">
          <AvatarPin person={theo} mood="joy" />
        </Floating>
        <Floating x={63.5} y={54} delay={3} className="w-[4.2cqw]">
          <AvatarPin person={ira} />
        </Floating>
        <Floating x={68} y={73.5} delay={4} className="w-[4.4cqw]">
          <img src={gifts.rocket.src} alt="" className="w-full drop-shadow-xl" />
        </Floating>
        <Floating x={73.5} y={27} delay={5} className="w-[3.6cqw]">
          <img src={reactions.heart.src} alt="" className="w-full drop-shadow-xl" />
        </Floating>
      </m.div>
    </div>
  );
}
