import type { Coordinates } from '../types/person';

export type PositionProblem = 'unsupported' | 'insecure' | 'denied' | 'unavailable' | 'timeout';

/** Where the device thinks it is. */
export interface Fix extends Coordinates {
  /** The real position is probably at most this far away. */
  accuracyKm: number;
}

export class PositionError extends Error {
  readonly reason: PositionProblem;

  constructor(reason: PositionProblem) {
    super(`No position: ${reason}`);
    this.name = 'PositionError';
    this.reason = reason;
  }
}

const REASONS: Record<number, PositionProblem> = { 1: 'denied', 2: 'unavailable', 3: 'timeout' };

interface WatchOptions {
  onFix: (fix: Fix) => void;
  /** Except after "denied", the browser keeps trying. */
  onProblem: (error: PositionError) => void;
}

/**
 * Follows the position of the device until the returned function is called. The browser
 * asks the person for permission first, so only call this after they have chosen to share
 * their location.
 */
export function watchPosition({ onFix, onProblem }: WatchOptions): () => void {
  if (!window.isSecureContext) {
    onProblem(new PositionError('insecure'));
    return () => {};
  }
  if (!('geolocation' in navigator)) {
    onProblem(new PositionError('unsupported'));
    return () => {};
  }

  // Some browsers still answer once after the watch has been cleared.
  let stopped = false;
  const id = navigator.geolocation.watchPosition(
    ({ coords: { latitude, longitude, accuracy } }) => {
      if (!stopped) onFix({ latitude, longitude, accuracyKm: accuracy / 1000 });
    },
    ({ code }) => {
      if (!stopped) onProblem(new PositionError(REASONS[code] ?? 'unavailable'));
    },
    { enableHighAccuracy: false, timeout: 20_000 },
  );
  return () => {
    stopped = true;
    navigator.geolocation.clearWatch(id);
  };
}

/** Whether the browser would share the position without asking. */
export async function isPositionAllowed(): Promise<boolean> {
  try {
    const { state } = await navigator.permissions.query({ name: 'geolocation' });
    return state === 'granted';
  } catch {
    return false;
  }
}
