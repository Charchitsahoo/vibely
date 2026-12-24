import { aisha, leo, zoe } from '../../data/demo-people';
import { AvatarFace } from '../avatar/AvatarFace';
import { Reveal } from '../ui/Reveal';
import { Section } from '../ui/Section';

export function About() {
  return (
    <Section
      id="about"
      labelledBy="about-title"
      className="lg:py-[calc(var(--spacing-section)*1.15)]"
    >
      <Reveal>
        <h2 id="about-title" className="text-title text-pretty">
          <span className="text-ink-mute">Feeds show you what people posted.</span> Vibely shows you
          where your people{' '}
          <span className="inline-flex -space-x-[0.28em] align-[-0.14em]" aria-hidden="true">
            {[leo, aisha, zoe].map((person) => (
              <AvatarFace
                key={person.id}
                look={person.look}
                backdrop={person.backdrop}
                mood="joy"
                className="size-[0.98em] ring-[0.06em] ring-night"
              />
            ))}
          </span>{' '}
          are, and gives you something fun to do about it.
        </h2>
      </Reveal>
      <Reveal
        delay={0.1}
        className="mt-10 grid gap-6 text-lead text-ink-soft md:grid-cols-2 md:gap-12 lg:mt-14 lg:ml-auto lg:max-w-4xl"
      >
        <p>
          Vibely is a social map playground. Your friends are avatars on a shared map, and every
          hello is something you can see: a wave, a dance, a rocket that lands at their feet.
        </p>
        <p>
          It is being built one piece at a time. What you see on this page is a taste of the
          experience, with the live map, gifts and chat on their way.
        </p>
      </Reveal>
    </Section>
  );
}
