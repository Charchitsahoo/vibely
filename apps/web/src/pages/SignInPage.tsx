import { Link, Navigate, useSearchParams } from 'react-router';
import { GoogleSignInLink } from '../components/auth/GoogleSignInLink';
import { Character } from '../components/avatar/Character';
import { ReactionBurst } from '../components/landing/ReactionBurst';
import { PageLoader } from '../components/layout/PageLoader';
import { GoogleMark } from '../components/ui/GoogleMark';
import { Logo } from '../components/ui/Logo';
import { Notice } from '../components/ui/Notice';
import { aisha, leo, maya } from '../data/demo-people';
import { reactions } from '../data/expressions';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

/** Explanations for the ?error= values the API and the protected pages send people here with. */
const PROBLEMS = new Map([
  ['cancelled', 'Signing in was cancelled. You can try again whenever you like.'],
  ['expired', 'That sign-in took too long or was already used. Please start again.'],
  ['failed', "Google couldn't confirm your account. Please try again."],
  [
    'unverified',
    "Google hasn't verified your email address yet. Verify it with Google, then come back.",
  ],
  [
    'email-in-use',
    'This email address already belongs to another Vibely account. Sign in with the Google account you used before.',
  ],
  ['unavailable', "Signing in isn't available right now. Please try again in a few minutes."],
  ['too-many-attempts', 'That was a lot of attempts. Wait ten minutes, then try again.'],
  ['session-ended', 'Your session has ended. Sign in again to continue.'],
]);

export function SignInPage() {
  useDocumentTitle('Sign in');
  const { status } = useAuth().session;
  const [params] = useSearchParams();
  const problem = PROBLEMS.get(params.get('error') ?? '');

  if (status === 'signed-in') return <Navigate to="/dashboard" replace />;
  if (status === 'checking') return <PageLoader />;

  return (
    <div className="relative grid min-h-svh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-gutter py-6 max-lg:order-2 lg:pl-[max(var(--spacing-gutter),calc(50vw-39rem))]">
        <Link
          to="/"
          aria-label="Vibely home"
          className="self-start rounded-lg max-lg:absolute max-lg:top-5 max-lg:z-10"
        >
          <Logo />
        </Link>
        <main className="mx-auto w-full max-w-md py-6 lg:mx-0 lg:my-auto lg:py-8">
          <h1 className="text-title">Your people are waiting.</h1>
          <p className="mt-5 text-lead text-ink-soft">
            Sign in with Google. If this is your first visit, that also creates your Vibely account.
          </p>
          {problem && (
            <Notice tone="problem" className="mt-6">
              {problem}
            </Notice>
          )}
          <GoogleSignInLink variant="light" size="lg" className="mt-8 w-full sm:w-auto">
            <GoogleMark className="size-5.5" />
            Continue with Google
          </GoogleSignInLink>
          <p className="mt-6 text-[0.9375rem] text-ink-mute">
            Google shares your name, email address and photo with Vibely, and nothing else.{' '}
            <Link
              to="/privacy"
              className="text-ink-soft underline underline-offset-4 hover:text-ink"
            >
              What we do with them
            </Link>
          </p>
        </main>
      </div>
      <Welcome />
    </div>
  );
}

function Welcome() {
  return (
    <div
      aria-hidden="true"
      className="@container relative isolate h-60 overflow-hidden bg-violet sm:h-80 lg:m-4 lg:h-auto lg:rounded-stage"
    >
      <span className="absolute bottom-[-38%] left-1/2 -z-10 h-[62%] w-[150%] -translate-x-1/2 rounded-[50%] bg-violet-deep lg:bottom-[-20%] lg:h-[50%]" />
      <div className="absolute inset-x-0 bottom-6 flex items-end justify-center -space-x-2 lg:bottom-[14%] lg:space-x-0">
        <Character look={leo.look} emote="wave" className="w-20 sm:w-28 lg:w-[28cqw]" />
        <span className="relative w-25 sm:w-34 lg:w-[37cqw]">
          <Character look={maya.look} emote="celebrate" className="w-full" />
          <ReactionBurst
            src={reactions.wave.src}
            count={5}
            rise={130}
            className="bottom-full left-1/2 size-14 -translate-x-1/2 max-sm:hidden lg:size-20"
          />
        </span>
        <Character look={aisha.look} emote="wave" className="w-20 sm:w-28 lg:w-[28cqw]" />
      </div>
    </div>
  );
}
