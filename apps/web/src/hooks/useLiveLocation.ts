import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { isPositionAllowed, PositionError } from '../services/geolocation';
import { createTracker, type Tracker } from '../services/live-location';
import { rememberLive, wasLive } from '../services/live-tab';
import type { Coordinates } from '../types/person';
import { useAccount, useAuth } from './useAuth';
import { useSocket, useSocketEvent } from './useSocket';

/** searching: this device is meant to be live, but has lost its position for now. */
export type Tracking = 'off' | 'live' | 'searching';

/**
 * Lets the spot of the signed-in person follow this device. Only starts after they have
 * chosen to share their location, and ends with the page.
 */
export function useLiveLocation(onDenied: () => void) {
  const { mergeAccount } = useAuth();
  const { id: accountId, locationSharing } = useAccount();
  const { socket, reconnections } = useSocket();
  const [tracking, setTracking] = useState<Tracking>('off');
  const [resumes] = useState(() => locationSharing && wasLive(accountId));
  const trackerRef = useRef<Tracker | null>(null);

  const end = useCallback(() => {
    trackerRef.current?.stop();
    trackerRef.current = null;
    rememberLive(null);
    setTracking('off');
  }, []);

  const handleSharingOff = useCallback(() => {
    end();
    mergeAccount({ locationSharing: false, location: null });
  }, [end, mergeAccount]);

  const reportDenied = useEffectEvent(onDenied);
  const denied = useRef(() => {});
  useEffect(() => {
    denied.current = () => reportDenied();
  }, []);

  /** Asks the browser for the position, which may ask the person. */
  const locate = useCallback((): Promise<Coordinates> => {
    trackerRef.current?.stop();
    const tracker = createTracker({
      socket,
      onSaved: (location) => mergeAccount({ location }),
      onSignal: (found) => setTracking(found ? 'live' : 'searching'),
      onEnd(reason) {
        if (reason === 'sharing-off') return handleSharingOff();
        end();
        denied.current();
      },
    });
    trackerRef.current = tracker;
    return tracker.position;
  }, [socket, mergeAccount, end, handleSharingOff]);

  /** Starts sending, once sharing has been turned on. */
  const follow = useCallback(() => {
    if (!trackerRef.current) return;
    trackerRef.current.follow();
    rememberLive(accountId);
    setTracking('live');
  }, [accountId]);

  // Carries on after a reload, but never brings up the browser's question by itself.
  useEffect(() => {
    let left = false;
    async function resume() {
      if (!(await isPositionAllowed()) || left) return;
      await locate();
      if (!left) follow();
    }
    if (resumes) {
      resume().catch((error: unknown) => {
        if (!(error instanceof PositionError)) throw error;
      });
    }
    return () => {
      left = true;
      trackerRef.current?.stop();
      trackerRef.current = null;
    };
  }, [resumes, locate, follow]);

  useEffect(() => {
    if (reconnections > 0) trackerRef.current?.resend();
  }, [reconnections]);

  // Other tabs and devices of the same person.
  useSocketEvent('location:disabled', handleSharingOff);
  useSocketEvent('visibility:changed', ({ visibility }) => mergeAccount({ visibility }));
  useSocketEvent('location:changed', ({ person: { id, location } }) => {
    if (id !== accountId) return;
    const { latitude, longitude } = location;
    const updatedAt = new Date().toISOString();
    mergeAccount({ locationSharing: true, location: { latitude, longitude, updatedAt } });
  });

  return { tracking, locate, follow, end };
}
