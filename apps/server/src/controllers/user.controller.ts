import type { Request, Response } from 'express';
import { getCurrentUser } from '../middleware/require-auth.ts';
import type { UserService } from '../services/user.service.ts';
import type { ProfileChanges } from '../types/user.ts';
import { toAccount } from './account.ts';

export function createUserController(users: UserService) {
  return {
    async updateProfile(req: Request, res: Response): Promise<void> {
      // validateBody has already checked the body on this route.
      const changes = req.body as ProfileChanges;
      const user = await users.updateProfile(getCurrentUser(res).id, changes);
      res.json({ status: 'ok', data: { user: toAccount(user) } });
    },
  };
}
