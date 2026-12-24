import { useState } from 'react';
import { Link } from 'react-router';
import cityUrl from '../assets/maps/city-isometric.svg';
import { AccountAvatar } from '../components/account/AccountAvatar';
import { PinFrame } from '../components/avatar/PinFrame';
import { buttonStyles } from '../components/ui/button-styles';
import { useAccount } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { Account } from '../types/account';

const NEW_ACCOUNT_MS = 10 * 60 * 1000;

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const user = useAccount();
  const [openedAt] = useState(() => Date.now());
  const isNew = openedAt - Date.parse(user.createdAt) < NEW_ACCOUNT_MS;

  return (
    <>
      <h1 className="text-title wrap-anywhere">
        {isNew ? 'Welcome to Vibely' : 'Welcome back'}, {user.displayName}.
      </h1>
      <div className="mt-8 grid gap-5 lg:mt-10 lg:grid-cols-[1fr_22rem]">
        <ComingSoonMap user={user} />
        <AccountCard user={user} />
      </div>
    </>
  );
}

function ComingSoonMap({ user }: { user: Account }) {
  return (
    <section
      aria-labelledby="map-title"
      className="relative isolate flex min-h-[30rem] flex-col overflow-hidden rounded-stage bg-surface shadow-tile lg:min-h-[36rem]"
    >
      <img
        src={cityUrl}
        alt=""
        className="absolute inset-0 -z-20 size-full object-cover opacity-55"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/75 via-35% to-transparent to-75%" />
      <div className="grid grow place-items-center pt-14 pb-10" aria-hidden="true">
        <div className="relative w-24 lg:w-28">
          <span className="absolute -bottom-[32%] left-1/2 h-[28%] w-[84%] -translate-x-1/2 rounded-[50%] border-2 border-violet-bright motion-safe:animate-ping-soft" />
          <div className="motion-safe:animate-bob">
            <PinFrame>
              <AccountAvatar user={user} className="size-full" />
            </PinFrame>
          </div>
        </div>
      </div>
      <div className="px-7 pb-7 lg:px-10 lg:pb-10">
        <h2 id="map-title" className="text-title">
          The social map is coming soon.
        </h2>
        <p className="mt-3 max-w-xl text-lead text-ink-soft">
          This is where you'll see your friends, wave at them and send gifts. You'll only appear on
          it if you want to.
        </p>
      </div>
    </section>
  );
}

function AccountCard({ user }: { user: Account }) {
  const details = [
    { term: 'Email', value: user.email },
    { term: 'Location sharing', value: user.locationSharing ? 'On, once the map opens' : 'Off' },
  ];

  return (
    <section
      aria-label="Your account"
      className="flex flex-col rounded-stage bg-surface-raised p-7 shadow-tile"
    >
      <AccountAvatar user={user} className="w-20" />
      <p className="mt-5 font-display text-heading font-bold wrap-anywhere">{user.displayName}</p>
      <p className="text-ink-soft">@{user.username}</p>
      <dl className="mt-7 grid gap-4 border-t border-white/10 pt-6">
        {details.map(({ term, value }) => (
          <div key={term}>
            <dt className="text-[0.9375rem] text-ink-mute">{term}</dt>
            <dd className="font-medium wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto pt-8">
        <Link to="/profile" className={buttonStyles('primary', 'md', 'w-full')}>
          Edit profile
        </Link>
      </div>
    </section>
  );
}
