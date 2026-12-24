import type { Coordinates } from '../types/person';
import type { Fix } from './geolocation';

const MIN_INTERVAL_MS = 10_000;
/** Positions are rounded to about this much before they are sent. */
const MIN_DISTANCE_KM = 0.1;
const RETRY_AFTER_MS = 5_000;
const KM_PER_DEGREE = 111.32;

/** Treats the earth as flat, which is good enough for distances within a region. */
export function getDistanceKm(a: Coordinates, b: Coordinates): number {
  const north = (a.latitude - b.latitude) * KM_PER_DEGREE;
  const degrees = Math.abs(a.longitude - b.longitude);
  const middle = ((a.latitude + b.latitude) / 2) * (Math.PI / 180);
  const east = Math.min(degrees, 360 - degrees) * KM_PER_DEGREE * Math.cos(middle);
  return Math.hypot(north, east);
}

/** Devices wander around their real position, the more so the less they know about it. */
export function hasMoved(from: Fix, to: Fix): boolean {
  return getDistanceKm(from, to) >= Math.max(MIN_DISTANCE_KM, to.accuracyKm / 2);
}

export interface SendResult {
  ok: boolean;
  retryAfterMs?: number;
}

interface LocationSenderOptions {
  send: (fix: Fix) => Promise<SendResult>;
  minIntervalMs?: number;
}

export type LocationSender = ReturnType<typeof createLocationSender>;

/**
 * Turns a stream of positions into as few updates as possible: only after moving, never
 * more often than the interval, and always with the latest position.
 */
export function createLocationSender(options: LocationSenderOptions) {
  const { send, minIntervalMs = MIN_INTERVAL_MS } = options;
  let latest: Fix | null = null;
  let lastSent: Fix | null = null;
  let waiting: Fix | null = null;
  let nextAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sending = false;
  let stopped = false;

  function schedule(): void {
    if (stopped || sending || !waiting) return;
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), Math.max(0, nextAt - Date.now()));
  }

  async function flush(): Promise<void> {
    const fix = waiting;
    if (!fix || stopped) return;
    waiting = null;
    sending = true;
    nextAt = Date.now() + minIntervalMs;
    const { ok, retryAfterMs = RETRY_AFTER_MS } = await send(fix);
    sending = false;
    if (ok) {
      lastSent = fix;
    } else {
      waiting ??= fix;
      nextAt = Date.now() + retryAfterMs;
    }
    schedule();
  }

  return {
    offer(fix: Fix): void {
      latest = fix;
      // Someone who has come back in the meantime has not moved after all.
      waiting = !lastSent || hasMoved(lastSent, fix) ? fix : null;
      schedule();
    },

    /** After a new connection, because the server no longer knows that this device is live. */
    resend(): void {
      if (!latest) return;
      waiting = latest;
      nextAt = 0;
      schedule();
    },

    stop(): void {
      stopped = true;
      waiting = null;
      clearTimeout(timer);
    },
  };
}
