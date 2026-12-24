import { AccountAvatar } from '../components/account/AccountAvatar';
import { ProfileForm } from '../components/account/ProfileForm';
import { useAccount } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function ProfilePage() {
  useDocumentTitle('Profile');
  const user = useAccount();

  return (
    <div className="grid gap-x-20 gap-y-10 lg:grid-cols-[20rem_1fr] xl:grid-cols-[24rem_1fr]">
      <div className="lg:sticky lg:top-14 lg:self-start">
        <h1 className="text-title">Your profile</h1>
        <div className="mt-8 flex items-center gap-5 lg:block">
          <AccountAvatar user={user} className="w-20 lg:w-32" />
          <div className="min-w-0 lg:mt-6">
            <p className="font-display text-heading font-bold wrap-anywhere">{user.displayName}</p>
            <p className="text-ink-soft">@{user.username}</p>
          </div>
        </div>
        {user.bio && <p className="mt-5 text-ink-soft wrap-anywhere">{user.bio}</p>}
        <dl className="mt-8 border-t border-white/10 pt-6">
          <dt className="font-semibold">Email</dt>
          <dd className="mt-1 text-ink-soft wrap-anywhere">{user.email}</dd>
          <dd className="mt-2 text-[0.9375rem] text-ink-mute">
            Your email and photo come from Google and can only be changed there. Your email is never
            shown to other people.
          </dd>
        </dl>
      </div>
      <ProfileForm user={user} />
    </div>
  );
}
