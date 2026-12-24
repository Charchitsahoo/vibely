import { type RequestHandler, Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.ts';
import { createPeopleController } from '../controllers/people.controller.ts';
import { createSocialController } from '../controllers/social.controller.ts';
import { createUserController } from '../controllers/user.controller.ts';
import { createAccountLimit } from '../middleware/rate-limits.ts';
import { createRequireAuth } from '../middleware/require-auth.ts';
import { createRequireDatabase } from '../middleware/require-database.ts';
import { createRequireTrustedOrigin } from '../middleware/require-trusted-origin.ts';
import type { GoogleAuth } from '../services/google.service.ts';
import type { Services } from '../services/index.ts';
import { createCookies } from '../utils/cookies.ts';
import { createAuthRouter } from './auth.routes.ts';
import { healthRouter } from './health.routes.ts';
import { createSocialRouter } from './social.routes.ts';
import { createUserRouter } from './user.routes.ts';

export interface ApiOptions {
  appUrl: string;
  /** Null when Google sign-in has not been configured. */
  google: GoogleAuth | null;
  isDatabaseReady: () => boolean;
  services: Services;
}

const preventCaching: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};

export function createApiRouter(options: ApiOptions): Router {
  const { appUrl, google, isDatabaseReady, services } = options;
  const { locations, sessions, users } = services;

  const cookies = createCookies(appUrl);

  const shared = {
    accountLimit: createAccountLimit(),
    requireAuth: createRequireAuth(sessions, cookies),
    requireDatabase: createRequireDatabase(isDatabaseReady),
  };
  const user = createUserController(users, locations);
  const people = createPeopleController(services.people);
  const authController = createAuthController({
    appUrl,
    cookies,
    google,
    isDatabaseReady,
    sessions,
    users,
  });

  const router = Router();
  router.use(preventCaching);
  router.use('/health', healthRouter);
  router.use(createRequireTrustedOrigin(appUrl));
  router.use('/auth', createAuthRouter({ ...shared, controller: authController }));
  router.use('/users', createUserRouter({ ...shared, people, user }));
  router.use(createSocialRouter({ ...shared, controller: createSocialController(services) }));
  return router;
}
