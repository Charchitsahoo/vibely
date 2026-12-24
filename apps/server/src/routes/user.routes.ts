import { type RequestHandler, Router } from 'express';
import type { createUserController } from '../controllers/user.controller.ts';
import { validateBody } from '../middleware/validate-body.ts';
import { profileChangesSchema } from '../validation/profile.schema.ts';

interface UserRouterOptions {
  accountLimit: RequestHandler;
  controller: ReturnType<typeof createUserController>;
  requireAuth: RequestHandler;
  requireDatabase: RequestHandler;
}

export function createUserRouter(options: UserRouterOptions): Router {
  const { accountLimit, controller, requireAuth, requireDatabase } = options;
  const router = Router();

  router.patch(
    '/profile',
    accountLimit,
    requireDatabase,
    requireAuth,
    validateBody(profileChangesSchema),
    controller.updateProfile,
  );

  return router;
}
