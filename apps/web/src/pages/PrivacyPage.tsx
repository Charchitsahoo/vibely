import type { ReactNode } from 'react';
import { TextPage } from '../components/layout/TextPage';

const TOPICS: ReadonlyArray<{ title: string; text: ReactNode }> = [
  {
    title: 'What Google shares',
    text: 'When you sign in, Google sends us your name, email address, profile photo and an account number that lets us recognise you next time. We never see your Google password, and we keep no access to your Google account.',
  },
  {
    title: 'What we store',
    text: 'The details above, plus what you add yourself: your username, display name, bio and location settings. While you are signed in, we also keep a record of your session. It is removed when you log out, or after 30 days.',
  },
  {
    title: 'Your location',
    text: 'Sharing is off until you turn it on, and your browser asks for permission first. We then save a spot up to 2 km away from you, not your exact position. While Vibely is open, that spot follows you. When you close Vibely, the last spot stays, and it is erased as soon as you stop sharing.',
  },
  {
    title: 'Who can see you',
    text: 'Nobody, until you choose otherwise in the settings. If you let everyone see you, people who are signed in can find your name, photo and bio, see when you are online, and see your spot while you share it. You can also limit this to your friends. Private messages are saved so that you and your friend can read them later, and only the two of you can open them. Your email address is never shown to anyone else.',
  },
  {
    title: 'The map',
    text: (
      <>
        The map images come from{' '}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener"
          className="text-violet-soft underline underline-offset-4 hover:text-ink"
        >
          OpenStreetMap
        </a>
        . Your browser loads them directly from there, so OpenStreetMap receives your IP address and
        the part of the map you look at, but nothing about your account.
      </>
    ),
  },
  {
    title: 'Cookies',
    text: 'We use cookies only to sign you in and keep you signed in. There are no advertising or tracking cookies.',
  },
  {
    title: 'Deleting your account',
    text: 'You cannot delete your account from within the app yet. This page will explain how once you can.',
  },
];

export function PrivacyPage() {
  return (
    <TextPage
      name="Privacy"
      title="What Vibely knows about you"
      lead="A plain summary of what the app stores today. Vibely is still being built, so this page changes whenever the app does."
    >
      <dl className="mt-14 grid max-w-5xl gap-x-16 gap-y-10 md:grid-cols-2">
        {TOPICS.map(({ title, text }) => (
          <div key={title}>
            <dt className="font-display text-heading font-bold">{title}</dt>
            <dd className="mt-2.5 text-ink-soft">{text}</dd>
          </div>
        ))}
      </dl>
    </TextPage>
  );
}
