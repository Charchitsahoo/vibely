import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { Spinner } from '../ui/Spinner';

const PROBLEM_VISIBLE_MS = 8_000;

/** Sign-out control for the page header, which it uses to position its error message. */
export function SignOutButton({ className }: { className?: string }) {
  const { signOut } = useAuth();
  const [state, setState] = useState<'idle' | 'pending' | 'failed'>('idle');
  const pending = state === 'pending';

  useEffect(() => {
    if (state !== 'failed') return;
    const timer = setTimeout(() => setState('idle'), PROBLEM_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [state]);

  async function handleClick() {
    setState('pending');
    try {
      await signOut();
    } catch {
      setState('failed');
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        className={cn('relative', className)}
        aria-busy={pending}
        disabled={pending}
        onClick={() => void handleClick()}
      >
        <span className={pending ? 'opacity-0' : undefined}>Sign out</span>
        {pending && (
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        )}
      </Button>
      {state === 'failed' && (
        <div className="absolute top-full right-gutter mt-3 w-max max-w-[min(26rem,calc(100%-2*var(--spacing-gutter)))] rounded-field bg-surface shadow-float">
          <Notice tone="problem">
            You're still signed in, because Vibely can't be reached. Please try again.
          </Notice>
        </div>
      )}
    </>
  );
}
