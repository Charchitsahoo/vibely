import type { Request, Response } from 'express';
import { getCurrentUser } from '../middleware/require-auth.ts';
import { getQuery } from '../middleware/validate.ts';
import type { Services } from '../services/index.ts';
import type { NotificationWithActor } from '../types/social.ts';
import type { InteractionInput, MessagesQuery } from '../validation/social.schema.ts';
import { toSummary } from './person.ts';

type WithId = Request<{ id: string }>;

/** The person comes without a location, because contacting someone does not reveal it. */
export function toNotification(notification: NotificationWithActor) {
  const { id, kind, item, count, read, createdAt, actor } = notification;
  const person = toSummary({ ...actor, location: null });
  return { id, kind, item, count, read, createdAt, person };
}

export function createSocialController({ chat, friends, interactions, notifications }: Services) {
  async function sendFriends(res: Response): Promise<void> {
    const lists = await friends.list(getCurrentUser(res).id);
    res.json({
      status: 'ok',
      data: {
        friends: lists.friends.map(toSummary),
        incoming: lists.incoming.map(toSummary),
        outgoing: lists.outgoing.map(toSummary),
      },
    });
  }

  /** Every change answers with the new lists. */
  const changeFriends =
    (change: (userId: string, otherId: string) => Promise<void>) =>
    async (req: Request, res: Response): Promise<void> => {
      const otherId = (req.params.id as string | undefined) ?? req.body.userId;
      await change(getCurrentUser(res).id, otherId);
      await sendFriends(res);
    };

  return {
    listFriends: (_req: Request, res: Response) => sendFriends(res),
    requestFriend: changeFriends(friends.request),
    acceptFriend: changeFriends(friends.accept),
    dismissRequest: changeFriends(friends.dismiss),
    removeFriend: changeFriends(friends.remove),

    async listChats(_req: Request, res: Response): Promise<void> {
      const conversations = await chat.listConversations(getCurrentUser(res).id);
      res.json({ status: 'ok', data: { conversations } });
    },

    async listMessages(req: WithId, res: Response): Promise<void> {
      const { before } = getQuery<MessagesQuery>(res);
      const page = await chat.getMessages(getCurrentUser(res).id, req.params.id, before);
      res.json({ status: 'ok', data: page });
    },

    async sendMessage(req: WithId, res: Response): Promise<void> {
      const message = await chat.send(getCurrentUser(res).id, req.params.id, req.body.text);
      res.status(201).json({ status: 'ok', data: { message } });
    },

    async readMessages(req: WithId, res: Response): Promise<void> {
      await chat.markRead(getCurrentUser(res).id, req.params.id);
      res.json({ status: 'ok' });
    },

    async listNotifications(_req: Request, res: Response): Promise<void> {
      const { notifications: found, unread } = await notifications.list(getCurrentUser(res).id);
      res.json({ status: 'ok', data: { notifications: found.map(toNotification), unread } });
    },

    async readNotifications(req: Request, res: Response): Promise<void> {
      await notifications.markRead(getCurrentUser(res).id, req.body);
      res.json({ status: 'ok' });
    },

    async act(req: Request, res: Response): Promise<void> {
      interactions.act(getCurrentUser(res), req.body.action);
      res.json({ status: 'ok' });
    },

    async interact(req: Request, res: Response): Promise<void> {
      const { userId, ...interaction } = req.body as InteractionInput;
      await interactions.send(getCurrentUser(res), userId, interaction);
      res.json({ status: 'ok' });
    },
  };
}
