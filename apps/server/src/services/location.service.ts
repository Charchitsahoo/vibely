import type { UserRepository } from '../repositories/user.repository.ts';
import type { Coordinates, SharingChanges, User } from '../types/user.ts';
import { toApproximateSpot } from '../utils/approximate-location.ts';
import { HttpError } from '../utils/http-error.ts';
import type { UserChanges } from './user-changes.ts';

/** Someone who stays in one place still counts as recently updated. */
const REFRESH_AFTER_MS = 60 * 60 * 1000;

export type LocationService = ReturnType<typeof createLocationService>;

export function isSameSpot(a: Coordinates | null, b: Coordinates | null): boolean {
  return a?.latitude === b?.latitude && a?.longitude === b?.longitude;
}

/** Everything people decide about their own location. */
export function createLocationService(users: UserRepository, changes: UserChanges) {
  const updateSharing = (userId: string, sharing: SharingChanges): Promise<User> =>
    changes.apply(userId, async () => {
      const user = await users.updateSharing(userId, sharing);
      if (!user) throw new HttpError(404, 'This account no longer exists');
      return user;
    });

  /** Keeps a spot near the given position, but never the position itself. */
  function save(userId: string, position: Coordinates, onlyIfMoved: boolean): Promise<User> {
    return changes.apply(userId, async (before) => {
      const spot = toApproximateSpot(userId, position);
      if (onlyIfMoved && before.locationSharing && before.location) {
        const age = Date.now() - before.location.updatedAt.getTime();
        if (isSameSpot(before.location, spot) && age < REFRESH_AFTER_MS) return before;
      }
      const user = await users.saveLocation(userId, spot);
      if (!user) throw new HttpError(409, 'Turn on location sharing first');
      return user;
    });
  }

  return {
    updateSharing,

    saveLocation: (userId: string, position: Coordinates) => save(userId, position, false),

    /** For a stream of positions. Most of them lead to the same spot and need no saving. */
    trackLocation: (userId: string, position: Coordinates) => save(userId, position, true),

    /** Also stops sharing, so an update that is still on its way is refused. */
    removeLocation: (userId: string) => updateSharing(userId, { locationSharing: false }),
  };
}
