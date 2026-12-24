import * as m from 'framer-motion/m';
import { AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import mapUrl from '../../assets/maps/city-plan.svg';
import { ira } from '../../data/demo-people';
import { cn } from '../../utils/cn';
import { SPRING_POP } from '../../utils/motion';
import { AvatarPin } from '../avatar/AvatarPin';
import { ChoiceGroup } from '../ui/ChoiceGroup';
import { Icon, type IconName } from '../ui/Icon';
import { Reveal } from '../ui/Reveal';
import { Section, SectionHeading } from '../ui/Section';

const CONTROLS: ReadonlyArray<{ icon: IconName; title: string; text: string }> = [
  {
    icon: 'pin',
    title: 'Optional location sharing',
    text: 'It stays off until you turn it on.',
  },
  {
    icon: 'users',
    title: 'Friends-only visibility',
    text: 'Share your spot with friends and nobody else.',
  },
  {
    icon: 'ghost',
    title: 'Invisible mode',
    text: "Look around without appearing on anyone's map.",
  },
  {
    icon: 'flag',
    title: 'Block and report',
    text: 'Remove someone from your map and flag what happened.',
  },
];

const AUDIENCES = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'friends', label: 'Friends' },
  { value: 'nobody', label: 'Nobody' },
] as const;
type Audience = (typeof AUDIENCES)[number]['value'];

export function Privacy() {
  return (
    <Section id="privacy" labelledBy="privacy-title" className="bg-surface">
      <div className="grid gap-14 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-20">
        <div>
          <SectionHeading
            id="privacy-title"
            title="You decide who finds you."
            lead="Location is personal, so these controls are planned into Vibely from the start. They are still being built, and this is how they are designed to work."
          />
          <ul className="mt-10 grid gap-6">
            {CONTROLS.map(({ icon, title, text }, index) => (
              <li key={title}>
                <Reveal delay={index * 0.07} className="flex gap-4">
                  <Icon name={icon} className="mt-0.5 size-6 shrink-0 text-violet-bright" />
                  <div>
                    <h3 className="font-sans text-lg font-semibold">{title}</h3>
                    <p className="mt-0.5 text-ink-soft">{text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
        <Reveal delay={0.1}>
          <VisibilityDemo />
        </Reveal>
      </div>
    </Section>
  );
}

function VisibilityDemo() {
  const [audience, setAudience] = useState<Audience>('friends');

  return (
    <div className="rounded-stage bg-night p-4 shadow-tile sm:p-6">
      <ChoiceGroup
        legend="Who can see Ira on the map?"
        options={AUDIENCES}
        value={audience}
        onChange={setAudience}
      />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Viewpoint title="What friends see" visible={audience !== 'nobody'} />
        <Viewpoint title="What everyone else sees" visible={audience === 'everyone'} />
      </div>
    </div>
  );
}

function Viewpoint({ title, visible }: { title: string; visible: boolean }) {
  return (
    <figure className="overflow-hidden rounded-tile bg-surface-raised">
      <div className="relative h-52 overflow-hidden sm:h-72">
        <img
          src={mapUrl}
          alt=""
          loading="lazy"
          className={cn(
            'absolute top-[-35%] left-[-60%] w-[330%] max-w-none transition duration-700',
            !visible && 'opacity-45 grayscale',
          )}
        />
        <AnimatePresence>
          {visible && (
            <m.div
              className="absolute top-[34%] left-1/2 -ml-9 w-18 origin-bottom"
              initial={{ opacity: 0, y: -46, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.4, transition: { duration: 0.2 } }}
              transition={SPRING_POP}
            >
              <AvatarPin person={ira} />
            </m.div>
          )}
        </AnimatePresence>
      </div>
      <figcaption className="px-5 py-4">
        <span className="block font-semibold">{title}</span>
        <span className="flex items-center gap-2 text-ink-soft" aria-live="polite">
          <Icon name={visible ? 'eye' : 'eye-off'} className="size-4.5 shrink-0" />
          {visible ? 'Ira on the map' : 'An empty street'}
        </span>
      </figcaption>
    </figure>
  );
}
