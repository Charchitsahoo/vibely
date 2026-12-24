import type { ReactNode } from 'react';
import { TextPage } from '../components/layout/TextPage';

const TOPICS: ReadonlyArray<{ title: string; text: ReactNode }> = [
  {
    title: 'What Google shares',
    text: 'When you sign in, Google sends us your name, email address, profile photo and an account number that lets us recognise you next time. We never see your Google password, and we keep no access to your Google account.',
  },
  {
    title: 'What we store',
    text: 'The details above, plus what you add yourself: your username, display name, bio and location preferences. While you are signed in, we also keep a record of your session. It is removed when you sign out, or after 30 days.',
  },
  {
    title: 'Your location',
    text: 'We do not collect it. The map is not open yet. When it opens, location sharing stays off until you turn it on.',
  },
  {
    title: 'Who can see you',
    text: 'Right now, only you can see your profile. Your email address will never be part of what other people see.',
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
