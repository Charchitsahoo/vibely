import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '../services/api';
import { endSession, fetchAccount, getAccountHint } from '../services/auth';
import { rememberLive } from '../services/live-tab';
import type { Account } from '../types/account';
import { AuthContext, type AuthContextValue, type Session } from './auth-context';

const CHECKING: Session = { status: 'checking', user: null };
const SIGNED_OUT: Session = { status: 'signed-out', user: null };
const EXPIRED: Session = { status: 'expired', user: null };
const UNREACHABLE: Session = { status: 'unreachable', user: null };

function isExpired(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/** Keeps track of who is signed in. The API is the only source of truth. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(() => (getAccountHint() ? CHECKING : SIGNED_OUT));
  const { status } = session;

  useEffect(() => {
    if (status !== 'checking') return;

    const controller = new AbortController();
    fetchAccount(controller.signal)
      .then((user) => setSession({ status: 'signed-in', user }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setSession(isExpired(error) ? EXPIRED : UNREACHABLE);
      });
    return () => controller.abort();
  }, [status]);

  useEffect(() => {
    // Someone may have signed in, signed out or switched accounts in another tab. Without
    // this check, changes could end up in an account other than the one on screen.
    function syncWithOtherTabs() {
      const accountId = getAccountHint();
      setSession((current) => {
        if (current.status === 'checking' || current.user?.id === accountId) return current;
        return accountId ? CHECKING : SIGNED_OUT;
      });
    }

    const events = ['focus', 'pageshow', 'visibilitychange'];
    for (const event of events) window.addEventListener(event, syncWithOtherTabs);
    return () => {
      for (const event of events) window.removeEventListener(event, syncWithOtherTabs);
    };
  }, []);

  useEffect(() => {
    if (status === 'signed-out' || status === 'expired') rememberLive(null);
  }, [status]);

  const retry = useCallback(() => setSession(CHECKING), []);

  const signOut = useCallback(async () => {
    await endSession();
    rememberLive(null);
    // A fresh page load leaves nothing of the account behind in memory.
    window.location.replace('/');
  }, []);

  const authorize = useCallback(async <T,>(request: Promise<T>) => {
    try {
      return await request;
    } catch (error) {
      if (isExpired(error)) setSession(EXPIRED);
      throw error;
    }
  }, []);

  const updateAccount = useCallback(
    async (request: Promise<Account>) => {
      const user = await authorize(request);
      setSession({ status: 'signed-in', user });
      return user;
    },
    [authorize],
  );

  const mergeAccount = useCallback((changes: Partial<Account>) => {
    setSession((current) =>
      current.user ? { status: 'signed-in', user: { ...current.user, ...changes } } : current,
    );
  }, []);

  const checkSession = useCallback(async () => {
    if (!getAccountHint()) {
      setSession(SIGNED_OUT);
      return false;
    }
    try {
      const user = await fetchAccount();
      setSession({ status: 'signed-in', user });
    } catch (error) {
      if (!isExpired(error)) return true;
      setSession(EXPIRED);
      return false;
    }
    return true;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      retry,
      signOut,
      authorize,
      updateAccount,
      mergeAccount,
      checkSession,
    }),
    [session, retry, signOut, authorize, updateAccount, mergeAccount, checkSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
