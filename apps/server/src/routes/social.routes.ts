import { type RequestHandler, Router } from 'express';
import type { createSocialController } from '../controllers/social.controller.ts';
import { createPersonalLimit } from '../middleware/rate-limits.ts';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.ts';
import {
  actionSchema,
  friendRequestSchema,
  idSchema,
  interactionSchema,
  messageSchema,
  messagesQuerySchema,
  readNotificationsSchema,
} from '../validation/social.schema.ts';

interface SocialRouterOptions {
  accountLimit: RequestHandler;
  controller: ReturnType<typeof createSocialController>;
  requireAuth: RequestHandler;
  requireDatabase: RequestHandler;
}

/** Friends, private messages, notifications, and what people send each other on the map. */
export function createSocialRouter(options: SocialRouterOptions): Router {
  const { accountLimit, controller, requireAuth, requireDatabase } = options;
  const router = Router();
  const personId = validateParams(idSchema);

  router.use(
    ['/friends', '/chats', '/notifications', '/interactions'],
    accountLimit,
    requireDatabase,
    requireAuth,
  );

  router.get('/friends', controller.listFriends);
  router.post(
    '/friends/requests',
    createPersonalLimit(20),
    validateBody(friendRequestSchema),
    controller.requestFriend,
  );
  router.post('/friends/requests/:id/accept', personId, controller.acceptFriend);
  router.delete('/friends/requests/:id', personId, controller.dismissRequest);
  router.delete('/friends/:id', personId, controller.removeFriend);

  router.get('/chats', controller.listChats);
  router
    .route('/chats/:id/messages')
    .all(personId)
    .get(validateQuery(messagesQuerySchema), controller.listMessages)
    .post(createPersonalLimit(40), validateBody(messageSchema), controller.sendMessage);
  router.post('/chats/:id/read', personId, controller.readMessages);

  router.get('/notifications', controller.listNotifications);
  router.post(
    '/notifications/read',
    validateBody(readNotificationsSchema),
    controller.readNotifications,
  );

  router.post(
    '/interactions/actions',
    createPersonalLimit(20),
    validateBody(actionSchema),
    controller.act,
  );
  router.post(
    '/interactions',
    createPersonalLimit(30),
    validateBody(interactionSchema),
    controller.interact,
  );

  return router;
}
