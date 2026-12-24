import { useReducedMotion } from 'framer-motion';
import * as m from 'framer-motion/m';
import type { ReactNode } from 'react';
import { aisha, type DemoPerson, ira, kabir, leo, maya, theo, zoe } from '../../data/demo-people';
import { gifts, reactions } from '../../data/expressions';
import { useElapsed } from '../../hooks/useElapsed';
import type { Emote } from '../../types/avatar';
import { cn } from '../../utils/cn';
import { SPRING_POP } from '../../utils/motion';
import { Character } from '../avatar/Character';
import { ReactionBurst } from '../avatar/ReactionBurst';

interface ActorProps {
  person: DemoPerson;
  /** Horizontal position in percent of the stage. */
  x: number;
  emote: Emote;
  order?: number;
  className?: string;
  children?: ReactNode;
}

function Actor({ person, x, emote, order = 0, className, children }: ActorProps) {
  return (
    <div
      className={cn('absolute bottom-[9%] w-[38%] max-w-52 -translate-x-1/2', className)}
      style={{ left: `${x}%` }}
    >
      <m.div
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 19, delay: order * 0.09 }}
      >
        <Character look={person.look} emote={emote} className="w-full" />
      </m.div>
      {children}
    </div>
  );
}

const ABOVE_HEAD = 'bottom-full left-1/2 size-14 -translate-x-1/2';

/** Points on the rocket's arc where it leaves a puff of smoke. */
const TRAIL = [0.12, 0.26, 0.4, 0.54, 0.68, 0.82].map((progress) => ({
  progress,
  x: 24 + 52 * progress,
  y: 60 - 4 * 44 * progress * (1 - progress),
}));
const FLIGHT_SECONDS = 1.5;

export function RocketScene() {
  const arrived = useElapsed(500 + FLIGHT_SECONDS * 1000);
  // Without the flight to watch, show the moment after the landing.
  const landed = useReducedMotion() || arrived;

  return (
    <>
      <Actor person={kabir} x={24} emote={landed ? 'laugh' : 'wave'} />
      <Actor person={zoe} x={76} emote={landed ? 'jump' : 'idle'} order={1}>
        {landed && <ReactionBurst src={gifts.superstar.src} count={5} className={ABOVE_HEAD} />}
      </Actor>

      {TRAIL.map(({ progress, x, y }) => (
        <m.span
          key={progress}
          className="absolute size-6 rounded-full bg-white/70"
          style={{ left: `${x}%`, top: `${y}%` }}
          initial={{ opacity: 0, scale: 0.2 }}
          animate={{ opacity: [0, 0.8, 0], scale: [0.2, 1, 1.9] }}
          transition={{ duration: 1.2, delay: 0.55 + progress * FLIGHT_SECONDS }}
        />
      ))}
      {!landed && (
        <m.div
          className="absolute inset-0"
          initial={{ x: '24%', y: '58%', opacity: 0 }}
          animate={{ x: '76%', y: ['58%', '15%', '52%'], opacity: 1 }}
          transition={{
            duration: FLIGHT_SECONDS,
            delay: 0.5,
            ease: 'linear',
            y: { duration: FLIGHT_SECONDS, delay: 0.5, ease: ['easeOut', 'easeIn'] },
            opacity: { duration: 0.15, delay: 0.5 },
          }}
        >
          <m.img
            src={gifts.rocket.src}
            alt=""
            className="absolute -top-12 -left-12 size-24"
            animate={{ rotate: [-6, 45, 96] }}
            transition={{ duration: FLIGHT_SECONDS, delay: 0.5, ease: 'linear' }}
          />
        </m.div>
      )}
    </>
  );
}

export function WaveScene() {
  const answered = useElapsed(1400);

  return (
    <>
      <Actor person={theo} x={26} emote="wave">
        <ReactionBurst src={reactions.wave.src} className={ABOVE_HEAD} />
      </Actor>
      <Actor person={aisha} x={74} emote={answered ? 'wave' : 'idle'} order={1}>
        {answered && <ReactionBurst src={reactions.wave.src} className={ABOVE_HEAD} />}
      </Actor>
    </>
  );
}

const CONFETTI_COLORS = ['#ffcb45', '#8cc8ff', '#ff7ac3', '#3ddc97', '#ffffff', '#c8b5ff'];
const CONFETTI = Array.from({ length: 30 }, (_, index) => ({
  id: index,
  x: (index * 37) % 100,
  delay: (index % 10) * 0.14,
  duration: 2.3 + (index % 5) * 0.28,
  spin: index % 2 ? 420 : -380,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
}));

export function PartyScene() {
  const joined = useElapsed(900);

  return (
    <>
      <Actor person={leo} x={20} emote={joined ? 'dance' : 'idle'} order={1} className="max-w-44" />
      <Actor person={ira} x={80} emote={joined ? 'dance' : 'idle'} order={2} className="max-w-44" />
      <Actor person={maya} x={50} emote="celebrate" />
      {CONFETTI.map(({ id, x, delay, duration, spin, color }) => (
        <m.span
          key={id}
          className="absolute -top-4 h-4 w-2.5 rounded-[3px]"
          style={{ left: `${x}%`, backgroundColor: color }}
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: '105cqh', rotate: spin, opacity: [0, 1, 1, 0.9] }}
          transition={{ duration, delay, ease: 'linear' }}
        />
      ))}
    </>
  );
}

const PILE_ON = [
  { src: reactions.laugh.src, x: 12, y: 30, size: 'size-16' },
  { src: reactions.heart.src, x: 28, y: 13, size: 'size-12' },
  { src: reactions.fire.src, x: 45, y: 7, size: 'size-14' },
  { src: reactions.laugh.src, x: 61, y: 12, size: 'size-20' },
  { src: reactions.celebrate.src, x: 80, y: 20, size: 'size-14' },
  { src: reactions.heart.src, x: 92, y: 38, size: 'size-12' },
] as const;

export function PileOnScene() {
  return (
    <>
      <Actor person={theo} x={21} emote="laugh" order={1} className="max-w-44" />
      <Actor person={aisha} x={79} emote="laugh" order={2} className="max-w-44" />
      <Actor person={kabir} x={50} emote="dance" />
      {PILE_ON.map(({ src, x, y, size }, index) => (
        <m.div
          key={x}
          className={cn('absolute -translate-x-1/2', size)}
          style={{ left: `${x}%`, top: `${y}%` }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING_POP, delay: 0.5 + index * 0.18 }}
        >
          <img
            src={src}
            alt=""
            className="size-full motion-safe:animate-bob"
            style={{ animationDelay: `${index * -0.9}s` }}
          />
        </m.div>
      ))}
    </>
  );
}
