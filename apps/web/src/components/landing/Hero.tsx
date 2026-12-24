import * as m from 'framer-motion/m';
import type { ReactNode } from 'react';
import { EASE_SOFT } from '../../utils/motion';
import { StartLink } from '../auth/StartLink';
import { ButtonLink } from '../ui/Button';
import { HeroScene } from './HeroScene';

function HeadlineLine({ order, children }: { order: number; children: ReactNode }) {
  return (
    <span className="-mb-[0.16em] block overflow-hidden pr-1 pb-[0.2em] whitespace-nowrap">
      <m.span
        className="block"
        initial={{ y: '105%' }}
        animate={{ y: 0 }}
        transition={{ duration: 0.9, delay: 0.08 + order * 0.16, ease: EASE_SOFT }}
      >
        {children}
      </m.span>
    </span>
  );
}

/** The word hops letter by letter once the headline has settled. */
function VibeWord() {
  return (
    <>
      <span className="sr-only">vibe</span>
      <span aria-hidden="true">
        {[...'vibe'].map((letter, index) => (
          <m.span
            key={letter}
            className="inline-block"
            animate={{ y: [0, '-0.16em', 0], rotate: [0, index % 2 ? 7 : -7, 0] }}
            transition={{ duration: 0.55, delay: 1.25 + index * 0.09, ease: 'easeOut' }}
          >
            {letter}
          </m.span>
        ))}
      </span>
    </>
  );
}

export function Hero() {
  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden lg:flex lg:min-h-[min(100svh,48rem)] xl:min-h-[min(100svh,60rem)] lg:items-center"
    >
      <div className="relative z-10 w-full px-gutter pt-32 lg:pt-28 lg:pb-16">
        <div className="mx-auto max-w-page">
          <h1 id="hero-title" className="text-display">
            <HeadlineLine order={0}>
              Your world<span className="text-azure">.</span>
            </HeadlineLine>
            <HeadlineLine order={1}>
              Your people<span className="text-online">.</span>
            </HeadlineLine>
            <HeadlineLine order={2}>
              Your <VibeWord />
              <span className="text-violet-bright">.</span>
            </HeadlineLine>
          </h1>

          <m.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: EASE_SOFT }}
          >
            <p className="mt-6 max-w-[33rem] text-lead text-ink-soft lg:max-xl:max-w-[28rem]">
              Meet your friends on a shared map, express yourself through playful interactions, and
              turn everyday moments into unforgettable connections.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <StartLink size="lg" arrow />
              <ButtonLink href="#preview" variant="secondary" size="lg">
                Explore Vibely
              </ButtonLink>
            </div>
            <p className="mt-6 text-[0.9375rem] text-ink-mute">
              Location sharing is always optional.
            </p>
          </m.div>
        </div>
      </div>
      <HeroScene />
    </section>
  );
}
