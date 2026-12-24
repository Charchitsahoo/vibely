import { type RequestHandler, Router } from 'express';
import type { createAuthController } from '../controllers/auth.controller.ts';
import { createSignInLimit } from '../middleware/rate-limits.ts';

interface AuthRouterOptions {
  accountLimit: RequestHandler;
  controller: ReturnType<typeof createAuthController>;
  requireAuth: RequestHandler;
  requireDatabase: RequestHandler;
}

export function createAuthRouter(options: AuthRouterOptions): Router {
  const { accountLimit, controller, requireAuth, requireDatabase } = options;
  const signInLimit = createSignInLimit(controller.tooManyAttempts);
  const router = Router();

  router.get('/google', signInLimit, controller.startGoogle);
  router.get('/google/callback', signInLimit, controller.finishGoogle);
  router.get('/me', accountLimit, requireDatabase, requireAuth, controller.getMe);
  router.post('/logout', accountLimit, requireDatabase, controller.logout);

  return router;
}
