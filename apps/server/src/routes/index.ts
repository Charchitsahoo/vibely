import { type RequestHandler, Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.ts';
import { createPeopleController } from '../controllers/people.controller.ts';
import { createUserController } from '../controllers/user.controller.ts';
import { createAccountLimit } from '../middleware/rate-limits.ts';
import { createRequireAuth } from '../middleware/require-auth.ts';
import { createRequireDatabase } from '../middleware/require-database.ts';
import { createRequireTrustedOrigin } from '../middleware/require-trusted-origin.ts';
import type { PeopleRepository } from '../repositories/people.repository.ts';
import type { SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
import type { GoogleAuth } from '../services/google.service.ts';
import { createLocationService } from '../services/location.service.ts';
import { createPeopleService } from '../services/people.service.ts';
import { createSessionService } from '../services/session.service.ts';
import { createUserService } from '../services/user.service.ts';
import { createCookies } from '../utils/cookies.ts';
import { createAuthRouter } from './auth.routes.ts';
import { healthRouter } from './health.routes.ts';
import { createUserRouter } from './user.routes.ts';

export interface ApiOptions {
  appUrl: string;
  /** Null when Google sign-in has not been configured. */
  google: GoogleAuth | null;
  isDatabaseReady: () => boolean;
  peopleRepository: PeopleRepository;
  sessionRepository: SessionRepository;
  userRepository: UserRepository;
}

const preventCaching: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};

export function createApiRouter(options: ApiOptions): Router {
  const { appUrl, google, isDatabaseReady, sessionRepository, userRepository } = options;

  const cookies = createCookies(appUrl);
  const sessions = createSessionService(sessionRepository, userRepository);
  const users = createUserService(userRepository);

  const shared = {
    accountLimit: createAccountLimit(),
    requireAuth: createRequireAuth(sessions, cookies),
    requireDatabase: createRequireDatabase(isDatabaseReady),
  };
  const user = createUserController(users, createLocationService(userRepository));
  const people = createPeopleController(createPeopleService(options.peopleRepository));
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
  return router;
}
