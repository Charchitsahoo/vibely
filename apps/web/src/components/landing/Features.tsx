import { useInView } from 'framer-motion';
import * as m from 'framer-motion/m';
import { type ReactNode, useId, useRef, useState } from 'react';
import cityUrl from '../../assets/maps/city-isometric.svg';
import { aisha, ira, kabir, leo, maya, theo, zoe } from '../../data/demo-people';
import { gifts, reactions } from '../../data/expressions';
import { useTimedEmote } from '../../hooks/useTimedEmote';
import type { Emote } from '../../types/avatar';
import { cn } from '../../utils/cn';
import { EASE_SOFT, SPRING_POP } from '../../utils/motion';
import { AvatarFace } from '../avatar/AvatarFace';
import { AvatarPin } from '../avatar/AvatarPin';
import { Character } from '../avatar/Character';
import { Reveal } from '../ui/Reveal';
import { Section, SectionHeading } from '../ui/Section';
import { Switch } from '../ui/Switch';
import { ReactionBurst } from '../avatar/ReactionBurst';

export function Features() {
  return (
    <Section id="features" labelledBy="features-title">
      <SectionHeading id="features-title" title="Less scrolling. More hanging out." />
      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:mt-16 lg:grid-cols-12">
        <MapFeature />
        <AvatarFeature />
        <GiftFeature />
        <ChatFeature />
        <ReactionFeature />
        <PrivacyFeature />
      </div>
    </Section>
  );
}

interface FeatureTileProps {
  title: string;
  text: string;
  className?: string;
  /** Overrides the colour of the description on saturated backgrounds. */
  textClassName?: string;
  children: ReactNode;
}

function FeatureTile({ title, text, className, textClassName, children }: FeatureTileProps) {
  return (
    <Reveal
      className={cn(
        'relative isolate flex flex-col overflow-hidden rounded-tile shadow-tile',
        className,
      )}
    >
      <div className="relative z-10 p-7 lg:p-8">
        <h3 className="text-heading">{title}</h3>
        <p className={cn('mt-2 max-w-[21rem] text-pretty', textClassName ?? 'text-ink-soft')}>
          {text}
        </p>
      </div>
      {children}
    </Reveal>
  );
}

function MapFeature() {
  const pins = [
    { person: aisha, className: 'top-[34%] left-[19%] w-16 lg:w-20', delay: 0 },
    { person: theo, className: 'top-[52%] left-[45%] w-14 lg:w-16', delay: -2 },
    { person: leo, className: 'top-[30%] left-[72%] w-16 lg:w-[4.5rem]', delay: -4 },
  ];

  return (
    <FeatureTile
      title="Your World on a Map"
      text="Discover friends through an interactive social map."
      className="min-h-[27rem] bg-surface md:col-span-2 lg:col-span-7 lg:min-h-[31rem]"
    >
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <img
          src={cityUrl}
          alt=""
          loading="lazy"
          className="absolute inset-x-0 top-[-12%] h-[124%] w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-b from-surface via-surface/70 via-28% to-transparent to-62%" />
        {pins.map(({ person, className, delay }) => (
          <div key={person.id} className={cn('absolute', className)}>
            <span
              className="absolute -bottom-[28%] left-1/2 h-[26%] w-[80%] -translate-x-1/2 rounded-[50%] border-2 opacity-70"
              style={{ borderColor: person.backdrop }}
            />
            <div className="motion-safe:animate-bob" style={{ animationDelay: `${delay}s` }}>
              <AvatarPin person={person} />
            </div>
          </div>
        ))}
      </div>
    </FeatureTile>
  );
}

const MOVES: ReadonlyArray<{ emote: Emote; label: string }> = [
  { emote: 'dance', label: 'Dance' },
  { emote: 'wave', label: 'Wave' },
  { emote: 'jump', label: 'Jump' },
  { emote: 'spin', label: 'Spin' },
];

function AvatarFeature() {
  const { emote, play } = useTimedEmote(3600);

  return (
    <FeatureTile
      title="Bring Avatars to Life"
      text="Dance, wave, jump, and express yourself."
      textClassName="text-white/85"
      className="bg-violet md:col-span-2 lg:col-span-5"
    >
      <div className="relative flex grow items-end justify-center px-6">
        <span className="absolute bottom-0 h-20 w-72 rounded-[50%] bg-violet-deep/55" />
        <m.div
          className="relative mb-5"
          onViewportEnter={() => play('dance')}
          viewport={{ once: true, amount: 0.8 }}
        >
          <Character look={kabir.look} emote={emote} className="w-44 lg:w-48" />
        </m.div>
      </div>
      <div
        role="group"
        aria-label="Try a move"
        className="relative m-3 mt-0 grid grid-cols-4 gap-1 rounded-[1.25rem] bg-violet-deep/80 p-1.5"
      >
        {MOVES.map((move) => (
          <button
            key={move.emote}
            type="button"
            onClick={() => play(move.emote)}
            className={cn(
              'h-11 rounded-2xl font-semibold transition-colors duration-300 active:scale-95',
              emote === move.emote ? 'bg-white text-violet-deep' : 'hover:bg-white/14',
            )}
          >
            {move.label}
          </button>
        ))}
      </div>
    </FeatureTile>
  );
}

function GiftFeature() {
  return (
    <FeatureTile
      title="Send Virtual Gifts"
      text="Surprise friends with fun virtual gifts."
      className="bg-surface-raised md:col-span-2 lg:col-span-8 lg:min-h-[21rem]"
    >
      <div className="mt-auto pt-4" aria-hidden="true">
        <div className="flex items-end justify-between gap-2 px-6 sm:px-10">
          {Object.values(gifts).map((gift, index) => (
            <m.div
              key={gift.id}
              className="w-[14.5%] max-w-24"
              initial={{ opacity: 0, y: -50, rotate: index % 2 ? 14 : -14 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ ...SPRING_POP, delay: 0.15 + index * 0.08 }}
            >
              <m.img
                src={gift.src}
                alt=""
                className="w-full origin-bottom"
                whileHover={{ y: -12, rotate: index % 2 ? 8 : -8, scale: 1.12 }}
                transition={SPRING_POP}
              />
            </m.div>
          ))}
        </div>
        <div className="mt-1.5 h-2.5 bg-surface-high" />
        <div className="flex h-14 items-start justify-between gap-2 overflow-hidden bg-surface px-6 sm:px-10">
          {Object.values(gifts).map((gift) => (
            <img
              key={gift.id}
              src={gift.src}
              alt=""
              className="w-[14.5%] max-w-24 -scale-y-100 opacity-10"
            />
          ))}
        </div>
      </div>
    </FeatureTile>
  );
}

function ReactionFeature() {
  const [burst, setBurst] = useState<{ id: string; key: number } | null>(null);

  return (
    <FeatureTile
      title="Real-Time Reactions"
      text="React instantly with emojis and animations."
      textClassName="text-white/90"
      className="min-h-[19rem] bg-azure lg:col-span-4 lg:min-h-[21rem]"
    >
      <div
        role="group"
        aria-label="Try a reaction"
        className="mt-auto grid grid-cols-5 gap-1.5 px-5 pb-6 sm:px-7 lg:gap-1 lg:px-5 xl:gap-2 xl:px-7"
      >
        <p className="col-span-full mb-2 text-sm font-semibold text-white/90">Tap one to try it</p>
        {Object.values(reactions).map((reaction) => (
          <button
            key={reaction.id}
            type="button"
            aria-label={reaction.label}
            onClick={() => setBurst({ id: reaction.id, key: Date.now() })}
            className="relative grid aspect-square w-full max-w-14 place-items-center justify-self-center rounded-full bg-night/25 transition duration-300 ease-bounce hover:-translate-y-1.5 hover:bg-night/35 active:scale-90"
          >
            <img src={reaction.src} alt="" className="w-[72%]" />
            {burst?.id === reaction.id && (
              <ReactionBurst
                key={burst.key}
                src={reaction.src}
                count={5}
                rise={150}
                className="top-0 size-11"
                onDone={() => setBurst(null)}
              />
            )}
          </button>
        ))}
      </div>
    </FeatureTile>
  );
}

function ChatFeature() {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const messages: Array<{ from: 'friend' | 'you'; content: ReactNode; bare?: boolean }> = [
    { from: 'friend', content: 'Rooftop in ten? The sky is showing off' },
    { from: 'you', content: 'Already on the map. Look up' },
    {
      from: 'friend',
      bare: true,
      content: <img src={gifts.teddy.src} alt="Teddy bear sticker" className="size-24" />,
    },
    {
      from: 'friend',
      bare: true,
      content: (
        <span className="relative block h-32 w-52 overflow-hidden rounded-2xl">
          <img
            src={cityUrl}
            alt="Photo of the city at night"
            loading="lazy"
            className="absolute top-[-70%] left-[-150%] w-[330%] max-w-none"
          />
        </span>
      ),
    },
    { from: 'you', content: 'On my way!' },
  ];

  return (
    <FeatureTile
      title="Private Conversations"
      text="Chat and share moments with friends."
      className="bg-surface md:col-span-2 lg:col-span-4 lg:row-span-2"
    >
      <ol
        ref={ref}
        aria-label="Example conversation"
        className="mt-auto flex flex-col gap-2.5 px-5 pb-6"
      >
        {messages.map(({ from, content, bare }, index) => (
          <m.li
            key={index}
            className={cn(
              'flex max-w-[88%] items-end gap-2',
              from === 'you' ? 'self-end' : 'self-start',
            )}
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={inView ? { opacity: 1, y: 0, scale: 1 } : undefined}
            transition={{ delay: 0.2 + index * 0.45, duration: 0.45, ease: EASE_SOFT }}
          >
            {from === 'friend' && (
              <AvatarFace look={zoe.look} backdrop={zoe.backdrop} className="size-8 shrink-0" />
            )}
            {bare ? (
              content
            ) : (
              <span
                className={cn(
                  'rounded-[1.25rem] px-4 py-2.5 leading-snug',
                  from === 'you'
                    ? 'rounded-br-md bg-violet text-white'
                    : 'rounded-bl-md bg-surface-high',
                )}
              >
                {content}
              </span>
            )}
          </m.li>
        ))}
        <li
          className="ml-10 flex w-fit gap-1.5 rounded-[1.25rem] rounded-bl-md bg-surface-high px-4 py-4"
          aria-label="Zoe is typing"
        >
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="size-1.5 rounded-full bg-ink-soft motion-safe:animate-typing"
              style={{ animationDelay: `${dot * 0.16}s` }}
            />
          ))}
        </li>
      </ol>
    </FeatureTile>
  );
}

function PrivacyFeature() {
  const [sharing, setSharing] = useState(true);
  const labelId = useId();

  return (
    <FeatureTile
      title="Your Privacy Matters"
      text="Control who can see your location and interact with you."
      className="min-h-[19rem] bg-surface-raised lg:col-span-4 lg:min-h-[21rem]"
    >
      <div className="mt-auto px-7 pb-7 lg:px-8 lg:pb-8">
        <div className="flex items-end gap-4" aria-hidden="true">
          <span className="relative w-16">
            <span
              className={cn(
                'absolute inset-0 rounded-full border-2 border-dashed border-ink-mute transition-opacity duration-300',
                sharing && 'opacity-0',
              )}
            />
            <span
              className={cn(
                'block transition duration-500 ease-bounce',
                !sharing && 'scale-50 opacity-0',
              )}
            >
              <AvatarPin person={ira} />
            </span>
          </span>
          <span className="flex -space-x-2.5 pb-1">
            {[maya, theo, zoe].map((person) => (
              <AvatarFace
                key={person.id}
                look={person.look}
                backdrop={person.backdrop}
                className={cn(
                  'size-9 ring-2 ring-surface-raised transition duration-500',
                  !sharing && 'opacity-35 grayscale',
                )}
              />
            ))}
          </span>
        </div>
        <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-night/45 py-3 pr-3 pl-4">
          <span>
            <span id={labelId} className="block font-semibold">
              Share my location
            </span>
            <span className="text-sm text-ink-soft" aria-live="polite">
              {sharing ? 'Friends can see you' : 'Nobody can see you'}
            </span>
          </span>
          <Switch checked={sharing} onChange={setSharing} labelledBy={labelId} />
        </div>
      </div>
    </FeatureTile>
  );
}
