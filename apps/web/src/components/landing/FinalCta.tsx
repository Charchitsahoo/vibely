import { useInView } from 'framer-motion';
import * as m from 'framer-motion/m';
import { useRef } from 'react';
import { aisha, kabir, leo, maya, zoe } from '../../data/demo-people';
import { reactions } from '../../data/expressions';
import type { Emote } from '../../types/avatar';
import { StartLink } from '../auth/StartLink';
import { Character } from '../avatar/Character';
import { Reveal } from '../ui/Reveal';
import { ReactionBurst } from '../avatar/ReactionBurst';

/** Friends start spread out around the planet and walk towards each other. */
const FRIENDS = [
  { person: leo, from: -58, to: -19.5, emote: 'wave' },
  { person: aisha, from: -34, to: -9.8, emote: 'idle' },
  { person: maya, from: -8, to: 0, emote: 'celebrate' },
  { person: kabir, from: 34, to: 9.8, emote: 'laugh' },
  { person: zoe, from: 58, to: 19.5, emote: 'dance' },
] as const satisfies ReadonlyArray<{ emote: Emote; [key: string]: unknown }>;

const WALK_SECONDS = 1.9;

export function FinalCta() {
  const ref = useRef<HTMLDivElement>(null);
  const arrived = useInView(ref, { once: true, amount: 0.35 });
  const active = useInView(ref, { amount: 0.2 });

  return (
    <section
      aria-labelledby="cta-title"
      className="relative overflow-hidden px-gutter pt-section text-center"
    >
      <Reveal className="relative z-10 mx-auto max-w-4xl">
        <h2 id="cta-title" className="text-title">
          The world feels smaller when your people are closer.
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-lead text-ink-soft">
          Find your people. Share your moments. Live your vibe.
        </p>
        <StartLink size="lg" className="mt-9" arrow />
      </Reveal>

      <div ref={ref} className="small-world relative mt-4" aria-hidden="true">
        <div className="small-world-planet absolute left-1/2 -translate-x-1/2">
          <Planet />
          {FRIENDS.map(({ person, from, to, emote }) => (
            <m.div
              key={person.id}
              className="absolute top-1/2 left-1/2 size-0"
              initial={{ rotate: from }}
              animate={arrived ? { rotate: to } : undefined}
              transition={{ duration: WALK_SECONDS, ease: [0.3, 0.1, 0.2, 1], delay: 0.2 }}
            >
              <div className="small-world-friend absolute -translate-x-1/2">
                <Character look={person.look} emote={active ? emote : 'idle'} className="w-full" />
              </div>
            </m.div>
          ))}
          {arrived && (
            <m.div
              className="absolute -top-[13%] left-1/2 z-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: WALK_SECONDS + 0.1, duration: 0.01 }}
            >
              <ReactionBurst
                src={reactions.heart.src}
                count={5}
                rise={110}
                className="size-12 -translate-x-1/2"
              />
            </m.div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Houses and trees around the horizon: angle, width, height and colour. */
const HOUSES = [
  [-47, 60, 74, '#28569f'],
  [-42.5, 46, 112, '#343c8c'],
  [-38, 66, 62, '#4d38b4'],
  [-31, 44, 92, '#343c8c'],
  [-27, 56, 58, '#28569f'],
  [27, 54, 86, '#4d38b4'],
  [31.5, 46, 58, '#343c8c'],
  [38, 62, 104, '#28569f'],
  [42.5, 44, 70, '#343c8c'],
  [47, 58, 90, '#4d38b4'],
] as const;
const TREES = [-49.5, -35, -33.5, -24.5, 24.5, 34.5, 36, 49.5];

function Planet() {
  return (
    <svg viewBox="-1000 -1000 2000 2000" className="size-full overflow-visible" fill="none">
      <defs>
        <radialGradient id="planet-fill" cx="0" cy="-1000" r="900" gradientUnits="userSpaceOnUse">
          <stop stopColor="#35349f" />
          <stop offset="0.55" stopColor="#171b3b" />
          <stop offset="1" stopColor="#0a0c1e" />
        </radialGradient>
      </defs>
      {HOUSES.map(([angle, width, height, color]) => (
        <g key={angle} transform={`rotate(${angle}) translate(${-width / 2} ${-996 - height})`}>
          <rect width={width} height={height + 14} rx="7" fill={color} />
          <path
            stroke="#ffd28a"
            strokeWidth="9"
            strokeDasharray="9 11"
            opacity="0.85"
            d={`M12 24h${width - 24}M12 46h${width - 24}`}
          />
        </g>
      ))}
      {TREES.map((angle) => (
        <g key={angle} transform={`rotate(${angle}) translate(0 -1000)`}>
          <path stroke="#1c6a78" strokeWidth="6" d="M0 6v-26" />
          <circle cy="-34" r="19" fill="#1c6a78" />
          <circle cx="-4" cy="-39" r="12" fill="#2f9c96" />
        </g>
      ))}
      <circle r="1000" fill="url(#planet-fill)" />
      <g stroke="#5a64d0" opacity="0.35">
        <circle r="962" strokeWidth="3" strokeDasharray="26 24" />
        <circle r="900" strokeWidth="22" opacity="0.35" />
        <circle r="900" strokeWidth="2" strokeDasharray="20 20" />
      </g>
      <circle r="999" stroke="#8f7bff" strokeWidth="5" opacity="0.8" />
    </svg>
  );
}
