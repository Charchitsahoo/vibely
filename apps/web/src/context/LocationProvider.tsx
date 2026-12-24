import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import { LocationDialog } from '../components/location/LocationDialog';
import { useAccount, useAuth } from '../hooks/useAuth';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { toApiError } from '../services/api';
import { PositionError, type PositionProblem } from '../services/geolocation';
import { removeLocation, saveLocation, updateSharing } from '../services/location';
import type { Account, Visibility } from '../types/account';
import { LocationContext, type LocationContextValue } from './location-context';

const POSITION_PROBLEMS: Record<PositionProblem, string> = {
  denied:
    "Your browser didn't allow it. Open the site settings next to the address bar, allow location, then try again.",
  unavailable:
    "Your device couldn't find its position. Check that location is turned on in its settings, then try again.",
  timeout: 'Finding your position took too long. Please try again.',
  unsupported: "This browser can't share a location. Please try another one.",
  insecure:
    'Browsers only share locations with secure pages. Open Vibely at an address that starts with https.',
};

function explain(error: unknown): string {
  return error instanceof PositionError
    ? POSITION_PROBLEMS[error.reason]
    : toApiError(error).message;
}

/** Keeps every control for the location in step, wherever it is on the page. */
export function LocationProvider({ children }: { children: ReactNode }) {
  const { updateAccount } = useAuth();
  const { visibility } = useAccount();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activity, setActivity] = useState<LocationContextValue['activity']>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pendingAudience, setPendingAudience] = useState<Visibility | null>(null);
  const [shares, setShares] = useState(0);
  const { tracking, locate, follow, end } = useLiveLocation(() => {
    setProblem(POSITION_PROBLEMS.denied);
  });
  const latestAttempt = useRef(0);
  const latestRequest = useRef<Promise<unknown>>(Promise.resolve());

  /** Sends changes one after another, so the last choice always wins. */
  const send = useCallback(
    async (request: () => Promise<Account>) => {
      const result = latestRequest.current.then(() => updateAccount(request()));
      latestRequest.current = result.catch(() => undefined);
      await result;
    },
    [updateAccount],
  );

  /** Shows the progress of the latest change, and why it did not work. */
  const run = useCallback(async (change: (isCurrent: () => boolean) => Promise<void>) => {
    const attempt = ++latestAttempt.current;
    const isCurrent = () => latestAttempt.current === attempt;
    setProblem(null);
    setActivity('saving');
    try {
      await change(isCurrent);
      return isCurrent();
    } catch (error) {
      if (isCurrent()) setProblem(explain(error));
      return false;
    } finally {
      if (isCurrent()) {
        setActivity(null);
        setPendingAudience(null);
      }
    }
  }, []);

  const openDialog = useCallback(() => {
    setProblem(null);
    setDialogOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    // Someone who closes the dialog has changed their mind. If the browser still answers
    // later, the position must not be used.
    if (activity === 'locating') end();
    latestAttempt.current += 1;
    setActivity(null);
    setPendingAudience(null);
    setProblem(null);
    setDialogOpen(false);
  }, [activity, end]);

  const share = useCallback(
    (audience?: Visibility) =>
      run(async (isCurrent) => {
        setActivity('locating');
        const position = await locate();
        if (!isCurrent()) return;
        setActivity('saving');
        try {
          await send(() => updateSharing({ enabled: true, visibility: audience }));
          await send(() => saveLocation(position));
        } catch (error) {
          end();
          throw error;
        }
        follow();
        setShares((count) => count + 1);
      }),
    [run, send, locate, follow, end],
  );

  const setAudience = useCallback(
    (audience: Visibility) => {
      setPendingAudience(audience);
      return run(() => send(() => updateSharing({ visibility: audience })));
    },
    [run, send],
  );

  const stop = useCallback(() => {
    // Whatever happens to the request, nothing more is sent from here.
    end();
    return run(() => send(removeLocation));
  }, [run, send, end]);

  const audience = pendingAudience ?? visibility;
  const value = useMemo<LocationContextValue>(
    () => ({
      activity,
      problem,
      audience,
      tracking,
      shares,
      openDialog,
      share,
      setAudience,
      stop,
    }),
    [activity, problem, audience, tracking, shares, openDialog, share, setAudience, stop],
  );

  return (
    <LocationContext value={value}>
      {children}
      <LocationDialog open={dialogOpen} onClose={closeDialog} />
    </LocationContext>
  );
}
