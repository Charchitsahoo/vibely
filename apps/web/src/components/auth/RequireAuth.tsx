import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../../hooks/useAuth';
import { PageLoader } from '../layout/PageLoader';
import { Button } from '../ui/Button';
import { LogoMark } from '../ui/Logo';

/** Only shows the pages inside it to people who are signed in. */
export function RequireAuth() {
  const { session, retry } = useAuth();

  switch (session.status) {
    case 'signed-in':
      return <Outlet />;
    case 'checking':
      return <PageLoader />;
    case 'unreachable':
      return <ConnectionProblem onRetry={retry} />;
    case 'expired':
      return <Navigate to="/sign-in?error=session-ended" replace />;
    case 'signed-out':
      return <Navigate to="/sign-in" replace />;
  }
}

function ConnectionProblem({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="grid min-h-svh place-items-center px-gutter py-16 text-center">
      <div role="alert" className="max-w-lg">
        <LogoMark className="mx-auto size-14" />
        <h1 className="mt-8 text-title">We lost the signal.</h1>
        <p className="mt-4 text-lead text-ink-soft">
          Vibely can't be reached right now. Your account is fine. Check your connection, or try
          again in a minute.
        </p>
        <Button size="lg" className="mt-8" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </main>
  );
}
