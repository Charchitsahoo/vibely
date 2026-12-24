import type { UserRepository } from '../repositories/user.repository.ts';
import type { Coordinates, SharingChanges, User } from '../types/user.ts';
import { toApproximateSpot } from '../utils/approximate-location.ts';
import { HttpError } from '../utils/http-error.ts';

export type LocationService = ReturnType<typeof createLocationService>;

/** Everything people decide about their own location. */
export function createLocationService(users: UserRepository) {
  async function updateSharing(userId: string, changes: SharingChanges): Promise<User> {
    const user = await users.updateSharing(userId, changes);
    if (!user) throw new HttpError(404, 'This account no longer exists');
    return user;
  }

  return {
    updateSharing,

    /** Keeps a spot near the given position, but never the position itself. */
    async saveLocation(userId: string, position: Coordinates): Promise<User> {
      const user = await users.saveLocation(userId, toApproximateSpot(userId, position));
      if (!user) throw new HttpError(409, 'Turn on location sharing first');
      return user;
    },

    /** Also stops sharing, so an update that is still on its way is refused. */
    removeLocation: (userId: string) => updateSharing(userId, { locationSharing: false }),
  };
}
