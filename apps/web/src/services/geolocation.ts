import type { Coordinates } from '../types/person';

export type PositionProblem = 'unsupported' | 'insecure' | 'denied' | 'unavailable' | 'timeout';

export class PositionError extends Error {
  readonly reason: PositionProblem;

  constructor(reason: PositionProblem) {
    super(`No position: ${reason}`);
    this.name = 'PositionError';
    this.reason = reason;
  }
}

const REASONS: Record<number, PositionProblem> = { 1: 'denied', 2: 'unavailable', 3: 'timeout' };

/**
 * Asks the browser where the device is, once. The browser asks the person for permission
 * first, so only call this after they have chosen to share their location.
 */
export function requestPosition(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext) return reject(new PositionError('insecure'));
    if (!('geolocation' in navigator)) return reject(new PositionError('unsupported'));

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      ({ code }) => reject(new PositionError(REASONS[code] ?? 'unavailable')),
      { enableHighAccuracy: false, timeout: 20_000 },
    );
  });
}
