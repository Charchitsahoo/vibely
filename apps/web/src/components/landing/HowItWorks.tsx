import { useInView } from 'framer-motion';
import * as m from 'framer-motion/m';
import { useRef } from 'react';
import { type DemoPerson, ira, leo, zoe } from '../../data/demo-people';
import { reactions } from '../../data/expressions';
import type { Emote } from '../../types/avatar';
import { EASE_SOFT } from '../../utils/motion';
import { Character } from '../avatar/Character';
import { Section, SectionHeading } from '../ui/Section';
import { ReactionBurst } from '../avatar/ReactionBurst';

interface Step {
  title: string;
  text: string;
  cast: ReadonlyArray<{ person: DemoPerson; emote: Emote }>;
}

/** One more friend joins at every stop. */
const STEPS: readonly Step[] = [
  {
    title: 'Join Vibely',
    text: 'Create your account.',
    cast: [{ person: ira, emote: 'wave' }],
  },
  {
    title: 'Find Your People',
    text: 'Connect with friends on the map.',
    cast: [
      { person: ira, emote: 'idle' },
      { person: leo, emote: 'wave' },
    ],
  },
  {
    title: 'Share the Vibe',
    text: 'React, send gifts, and chat.',
    cast: [
      { person: leo, emote: 'laugh' },
      { person: ira, emote: 'celebrate' },
      { person: zoe, emote: 'dance' },
    ],
  },
];

const STOP_SECONDS = 0.75;

export function HowItWorks() {
  return (
    <Section id="how-it-works" labelledBy="how-title" className="overflow-hidden bg-night-deep">
      <SectionHeading
        id="how-title"
        title="Up and waving in three steps."
        className="text-center max-lg:text-left lg:mx-auto"
      />
      <ol className="mt-14 -mx-gutter grid gap-14 lg:mx-[calc(50%-50vw)] lg:mt-10 lg:grid-cols-3 lg:gap-0">
        {STEPS.map((step, index) => (
          <StepStop key={step.title} step={step} index={index} />
        ))}
      </ol>
    </Section>
  );
}

function StepStop({ step, index }: { step: Step; index: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const reached = useInView(ref, { once: true, amount: 0.5 });
  const active = useInView(ref, { amount: 0.4 });
  const arrival = index * STOP_SECONDS;

  return (
    <li ref={ref}>
      <div className="relative h-60 lg:h-80" aria-hidden="true">
        <Road travelled={reached} delay={arrival} />
        <div className="absolute inset-x-0 bottom-[3.6rem] flex justify-center -space-x-5">
          {step.cast.map(({ person, emote }, order) => (
            <m.div
              key={person.id}
              className="w-[31%] max-w-38 shrink-0"
              initial={{ opacity: 0, y: -60 }}
              animate={reached ? { opacity: 1, y: 0 } : undefined}
              transition={{
                type: 'spring',
                stiffness: 220,
                damping: 16,
                delay: arrival + 0.3 + order * 0.12,
              }}
            >
              <Character look={person.look} emote={active ? emote : 'idle'} className="w-full" />
            </m.div>
          ))}
        </div>
        {index === STEPS.length - 1 && active && (
          <ReactionBurst
            src={reactions.celebrate.src}
            count={5}
            rise={90}
            className="top-6 left-1/2 size-12 -translate-x-1/2"
          />
        )}
      </div>
      <div className="px-gutter text-center">
        <h3 className="text-heading">
          <span className="mr-2.5 text-violet-bright">{index + 1}</span>
          {step.title}
        </h3>
        <p className="mt-2 text-lead text-balance text-ink-soft">{step.text}</p>
      </div>
    </li>
  );
}

const ROAD = 'M0 62C110 62 110 34 200 34S290 62 400 62';

/** Segments start and end at the same height, so neighbouring steps form one street. */
function Road({ travelled, delay }: { travelled: boolean; delay: number }) {
  return (
    <div className="absolute -inset-x-px bottom-0 h-28">
      <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="size-full" fill="none">
        <path
          d={ROAD}
          stroke="var(--color-surface-raised)"
          strokeWidth="46"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={ROAD}
          stroke="var(--color-line)"
          strokeWidth="2"
          strokeDasharray="12 12"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <m.div
        className="absolute inset-0"
        initial={{ clipPath: 'inset(0% 100% 0% 0%)' }}
        animate={travelled ? { clipPath: 'inset(0% 0% 0% 0%)' } : undefined}
        transition={{ duration: STOP_SECONDS + 0.15, delay, ease: EASE_SOFT }}
      >
        <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="size-full" fill="none">
          <path
            d={ROAD}
            stroke="var(--color-violet)"
            strokeWidth="6"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </m.div>
    </div>
  );
}
