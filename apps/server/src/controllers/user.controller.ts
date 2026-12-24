import type { Request, Response } from 'express';
import { getCurrentUser } from '../middleware/require-auth.ts';
import type { LocationService } from '../services/location.service.ts';
import type { UserService } from '../services/user.service.ts';
import type { Coordinates, ProfileChanges, User } from '../types/user.ts';
import type { SharingInput } from '../validation/location.schema.ts';
import { toAccount } from './account.ts';

function sendAccount(res: Response, user: User): void {
  res.json({ status: 'ok', data: { user: toAccount(user) } });
}

/** Changes to the signed-in person's own account. validateBody has checked the bodies. */
export function createUserController(users: UserService, locations: LocationService) {
  return {
    async updateProfile(req: Request, res: Response): Promise<void> {
      const changes = req.body as ProfileChanges;
      sendAccount(res, await users.updateProfile(getCurrentUser(res).id, changes));
    },

    async updateSharing(req: Request, res: Response): Promise<void> {
      const { enabled, visibility } = req.body as SharingInput;
      const changes = {
        ...(enabled !== undefined && { locationSharing: enabled }),
        ...(visibility && { visibility }),
      };
      sendAccount(res, await locations.updateSharing(getCurrentUser(res).id, changes));
    },

    async saveLocation(req: Request, res: Response): Promise<void> {
      const position = req.body as Coordinates;
      sendAccount(res, await locations.saveLocation(getCurrentUser(res).id, position));
    },

    async removeLocation(_req: Request, res: Response): Promise<void> {
      sendAccount(res, await locations.removeLocation(getCurrentUser(res).id));
    },
  };
}
