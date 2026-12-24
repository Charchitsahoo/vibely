import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Icon } from '../ui/Icon';
import { Notice } from '../ui/Notice';
import { Spinner } from '../ui/Spinner';

const PROBLEM_VISIBLE_MS = 8_000;

/** Ends the session. Its place on the page decides what the button looks like. */
export function SignOutButton({ className }: { className: string }) {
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
      <button
        type="button"
        className={className}
        aria-busy={pending}
        disabled={pending}
        onClick={() => void handleClick()}
      >
        {pending ? <Spinner /> : <Icon name="log-out" />}
        Log out
      </button>
      {state === 'failed' && (
        <Notice tone="problem" className="mt-2 text-[0.9375rem]">
          You're still signed in, because Vibely can't be reached. Please try again.
        </Notice>
      )}
    </>
  );
}
