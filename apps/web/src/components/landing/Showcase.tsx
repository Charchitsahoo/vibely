import { useInView } from 'framer-motion';
import { type ComponentType, useRef, useState } from 'react';
import { useStoryBeat } from '../../hooks/useStoryBeat';
import { cn } from '../../utils/cn';
import { Reveal } from '../ui/Reveal';
import { Section, SectionHeading } from '../ui/Section';
import { PartyScene, PileOnScene, RocketScene, WaveScene } from './MomentScenes';

interface Moment {
  title: string;
  caption: string;
  stage: string;
  Scene: ComponentType;
}

const MOMENTS: readonly Moment[] = [
  {
    title: 'Kabir sends a rocket',
    caption: 'Zoe did not see that coming.',
    stage: 'bg-violet-deep',
    Scene: RocketScene,
  },
  {
    title: 'Theo waves hello',
    caption: 'Aisha waves right back.',
    stage: 'bg-azure',
    Scene: WaveScene,
  },
  {
    title: 'Maya starts a celebration',
    caption: 'Two seconds later, it is a party.',
    stage: 'bg-violet',
    Scene: PartyScene,
  },
  {
    title: 'Everybody piles on',
    caption: 'One good joke, a sky full of reactions.',
    stage: 'bg-indigo',
    Scene: PileOnScene,
  },
];
const MOMENT_MS = 5600;

export function Showcase() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.45 });
  const [autoplay, setAutoplay] = useState(true);
  const { beat, setBeat } = useStoryBeat(MOMENTS.length, MOMENT_MS, inView && autoplay);
  // Choosing a moment again replays it.
  const [replay, setReplay] = useState(0);
  const moment = MOMENTS[beat] ?? MOMENTS[0]!;

  return (
    <Section labelledBy="showcase-title">
      <SectionHeading
        id="showcase-title"
        title="Say it with a rocket."
        lead="Some things don't need a message. Pick a moment and watch it play out."
      />
      <Reveal className="mt-12 lg:mt-16">
        <div ref={ref} className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:gap-12">
          <ul className="flex flex-col justify-center max-lg:order-2">
            {MOMENTS.map(({ title, caption }, index) => {
              const selected = index === beat;
              return (
                <li key={title} className="border-b border-white/10 last:border-0">
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setAutoplay(false);
                      setBeat(index);
                      setReplay((count) => count + 1);
                    }}
                    className={cn(
                      'w-full py-5 text-left transition-colors duration-300',
                      selected ? 'text-ink' : 'text-ink-mute hover:text-ink-soft',
                    )}
                  >
                    <span className="block font-display text-heading font-bold">{title}</span>
                    <span
                      className={cn(
                        'grid transition-[grid-template-rows,opacity] duration-500 ease-soft',
                        selected ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                      )}
                    >
                      <span className="overflow-hidden">
                        <span className="block pt-1.5 text-ink-soft">{caption}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div
            aria-hidden="true"
            className={cn(
              '@container-[size] relative isolate h-[25rem] overflow-hidden rounded-stage transition-colors duration-700 sm:h-[31rem] lg:h-[35rem]',
              moment.stage,
            )}
          >
            <Skyline />
            <span className="absolute bottom-[-24%] left-1/2 h-[46%] w-[130%] -translate-x-1/2 rounded-[50%] bg-night/25" />
            {inView && <moment.Scene key={`${beat}-${replay}`} />}
          </div>
        </div>
      </Reveal>
    </Section>
  );
}

const ROOFTOPS = [
  [0, 90],
  [62, 140],
  [118, 104],
  [176, 178],
  [240, 128],
  [302, 92],
  [356, 156],
  [420, 206],
  [484, 120],
  [540, 168],
  [604, 98],
  [662, 146],
  [722, 190],
  [786, 112],
  [844, 152],
  [904, 96],
  [960, 134],
] as const;

function Skyline() {
  return (
    <svg
      viewBox="0 0 1000 300"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-[14%] h-[52%] w-full text-night opacity-20"
      fill="currentColor"
    >
      {ROOFTOPS.map(([x, height]) => (
        <rect key={x} x={x} y={300 - height} width="50" height={height} rx="5" />
      ))}
    </svg>
  );
}
