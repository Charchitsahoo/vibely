import { type RequestHandler, Router } from 'express';
import type { createPeopleController } from '../controllers/people.controller.ts';
import type { createUserController } from '../controllers/user.controller.ts';
import { createPersonalLimit } from '../middleware/rate-limits.ts';
import { validateBody, validateQuery } from '../middleware/validate.ts';
import {
  locationSchema,
  mapQuerySchema,
  searchQuerySchema,
  sharingChangesSchema,
} from '../validation/location.schema.ts';
import { profileChangesSchema } from '../validation/profile.schema.ts';

interface UserRouterOptions {
  accountLimit: RequestHandler;
  people: ReturnType<typeof createPeopleController>;
  requireAuth: RequestHandler;
  requireDatabase: RequestHandler;
  user: ReturnType<typeof createUserController>;
}

export function createUserRouter(options: UserRouterOptions): Router {
  const { accountLimit, people, requireAuth, requireDatabase, user } = options;
  const router = Router();

  // Nothing about people is available without signing in.
  router.use(accountLimit, requireDatabase, requireAuth);

  router.patch('/profile', validateBody(profileChangesSchema), user.updateProfile);
  router.patch('/location-sharing', validateBody(sharingChangesSchema), user.updateSharing);
  router
    .route('/location')
    .put(createPersonalLimit(10), validateBody(locationSchema), user.saveLocation)
    .delete(user.removeLocation);

  router.get('/map', validateQuery(mapQuerySchema), people.showMap);
  router.get('/search', validateQuery(searchQuerySchema), people.search);
  router.get('/suggestions', people.suggest);
  // Comes last, because it matches every other address as well.
  router.get('/:id', people.showProfile);

  return router;
}
