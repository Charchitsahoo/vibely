import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { SignOutButton } from '../components/auth/SignOutButton';
import { AudienceChoice } from '../components/location/AudienceChoice';
import { LocationStatus } from '../components/location/LocationStatus';
import { SharingControls } from '../components/location/SharingControls';
import { Button } from '../components/ui/Button';
import { buttonStyles } from '../components/ui/button-styles';
import { Notice } from '../components/ui/Notice';
import { useAccount } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLocationSharing } from '../hooks/useLocationSharing';

export function SettingsPage() {
  useDocumentTitle('Settings');
  const { email, locationSharing } = useAccount();
  const { audience, openDialog, problem, setAudience } = useLocationSharing();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-title">Settings</h1>
      {problem && (
        <Notice tone="problem" className="mt-6">
          {problem}
        </Notice>
      )}
      <div className="mt-8 grid gap-5 lg:mt-10">
        <SettingsSection title="Privacy">
          <AudienceChoice value={audience} onChange={(value) => void setAudience(value)} />
        </SettingsSection>
        <SettingsSection title="Location">
          <LocationStatus />
          <div className="mt-5">
            {locationSharing ? (
              <SharingControls />
            ) : (
              <Button onClick={openDialog}>Share my location</Button>
            )}
          </div>
        </SettingsSection>
        <SettingsSection title="Account">
          <p className="text-ink-soft wrap-anywhere">
            You're signed in with Google as {email}. Only you can see this address.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/profile" className={buttonStyles('secondary')}>
              Edit profile
            </Link>
            <SignOutButton className={buttonStyles('secondary')} />
          </div>
        </SettingsSection>
      </div>
      <p className="mt-8 text-ink-soft">
        Curious what Vibely stores about you?{' '}
        <Link
          to="/privacy"
          className="text-violet-soft underline underline-offset-4 hover:text-ink"
        >
          Read the short version
        </Link>
        .
      </p>
    </div>
  );
}

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-tile bg-surface p-6 shadow-tile sm:p-7">
      <h2 className="mb-5 text-heading">{title}</h2>
      {children}
    </section>
  );
}
